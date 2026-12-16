import { randomUUID } from "node:crypto";
import { rename } from "node:fs/promises";
import { join } from "node:path";
import { withBrowser } from "./browser.ts";
import { network } from "./collectors/network.ts";
import { config } from "./config.ts";
import { metadata } from "./metadata.ts";
import { save } from "./output.ts";

async function main() {
  if (process.argv.length !== 3 || process.argv[2] !== "network") {
    throw new Error("Usage: npm run measure -- network");
  }
  const info = metadata();
  const id = info.startedAt.replace(/[-:]/g, "").replace("T", "-").slice(0, 15) + "-" + randomUUID().slice(0, 8);
  const target = join("measurements", id, "network");
  const partial = target + ".partial";
  const runs = [];
  for (let i = 1; i <= config.runs; i++) {
    const dir = join(partial, "run-" + String(i).padStart(2, "0"));
    const startedAt = new Date().toISOString();
    console.log("Recording", dir);
    const result = await withBrowser(page => network(page, dir));
    runs.push({ startedAt, ...result });
  }
  await save(partial, "metadata", { ...info, runs, finishedAt: new Date().toISOString() });
  await rename(partial, target);
  console.log("Saved", target);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
