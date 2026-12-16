import { open } from "node:fs/promises";
import { join } from "node:path";
import type { Page } from "playwright";
import { initialLoad } from "../scenarios/initial-load.ts";
import { interaction } from "../scenarios/interaction.ts";

const includedCategories = [
  "devtools.timeline", "disabled-by-default-devtools.timeline", "disabled-by-default-devtools.timeline.frame",
  "disabled-by-default-devtools.timeline.stack", "disabled-by-default-v8.cpu_profiler",
  "v8", "v8.execute", "blink.user_timing", "loading", "toplevel", "latencyInfo", "input", "rail",
];

export async function performanceTrace(page: Page, dir: string, phase: string) {
  const session = await page.context().newCDPSession(page);
  try {
    await session.send("Tracing.start", {
      transferMode: "ReturnAsStream", streamFormat: "json",
      traceConfig: { includedCategories, excludedCategories: ["*"], recordMode: "recordUntilFull" },
    });
    await initialLoad(page);
    const scenario = phase === "interaction" ? await interaction(page) : null;
    await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    const completed = new Promise<string>((resolve, reject) => {
      const timeout = setTimeout(() => reject(Error("Trace timeout")), 60000);
      session.once("Tracing.tracingComplete", event => {
        clearTimeout(timeout);
        if (!event.stream || event.dataLossOccurred) reject(Error("Incomplete trace"));
        else resolve(event.stream);
      });
      session.send("Tracing.end").catch(error => { clearTimeout(timeout); reject(error); });
    });
    const handle = await completed;
    const file = await open(join(dir, phase + ".json"), "wx", 0o600);
    try {
      while (true) {
        const part = await session.send("IO.read", { handle });
        await file.writeFile(Buffer.from(part.data, part.base64Encoded ? "base64" : "utf8"));
        if (part.eof) break;
      }
      if (!(await file.stat()).size) throw Error("Empty trace");
    } finally {
      await file.close();
      await session.send("IO.close", { handle });
    }
    return { scenario, includedCategories };
  } finally {
    await session.detach();
  }
}
