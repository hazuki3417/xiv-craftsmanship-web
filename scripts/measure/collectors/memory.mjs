import { closeSync, openSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { initialLoad } from "../scenarios/initial-load.mjs";
import { interaction } from "../scenarios/interaction.mjs";

/** @param {import("playwright").Page} page */
export async function memory(page, dir) {
  const session = await page.context().newCDPSession(page);
  async function snapshot(name) {
    await page.evaluate(async () => {
      await Promise.allSettled(document.getAnimations().filter(a =>
        a.playState === "running" && a.effect?.getTiming().iterations !== Infinity
      ).map(a => a.finished));
    });
    await session.send("HeapProfiler.collectGarbage");
    const fd = openSync(join(dir, name + ".heapsnapshot"), "wx", 0o600);
    let error;
    let received = false;
    const append = ({ chunk }) => {
      if (error) return;
      try {
        writeFileSync(fd, chunk);
        received = true;
      } catch (cause) { error = cause; }
    };
    session.on("HeapProfiler.addHeapSnapshotChunk", append);
    try {
      await session.send("HeapProfiler.takeHeapSnapshot", { reportProgress: false });
      if (error) throw error;
      if (!received) throw Error("Empty snapshot");
    } finally {
      session.off("HeapProfiler.addHeapSnapshotChunk", append);
      closeSync(fd);
    }
  }
  try {
    await session.send("HeapProfiler.enable");
    await initialLoad(page);
    await snapshot("initial");
    const scenarios = [];
    for (let i = 1; i <= 6; i++) {
      scenarios.push(await interaction(page));
      if (i === 1 || i === 6) await snapshot("after-" + i);
    }
    return { scenarios };
  } finally {
    await session.detach();
  }
}
