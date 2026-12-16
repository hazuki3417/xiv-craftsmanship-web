import { randomUUID } from "node:crypto";
import { mkdir, rename } from "node:fs/promises";
import { join } from "node:path";
import { withBrowser } from "./browser.ts";
import { network } from "./collectors/network.ts";
import { coverage } from "./collectors/coverage.ts";
import { performanceTrace } from "./collectors/performance.ts";
import { memory } from "./collectors/memory.ts";
import { bundle } from "./collectors/bundle.ts";
import { lighthouse } from "./collectors/lighthouse.ts";
import { config } from "./config.ts";
import { metadata } from "./metadata.ts";
import { save } from "./output.ts";

type Target = keyof typeof config.runs;
const targets = Object.keys(config.runs) as Target[];

async function run(name: Target, dir: string) {
  await mkdir(dir, { recursive: true });
  if (name === "bundle") return bundle(dir);
  if (name === "lighthouse") return lighthouse(dir);
  if (name === "network") return withBrowser(page => network(page, dir));
  if (name === "memory") return withBrowser(page => memory(page, dir));
  const collector = name === "coverage" ? coverage : performanceTrace;
  const phases = [];
  for (const phase of ["initial-load", "interaction"]) {
    const result = await withBrowser(async page => await collector(page, dir, phase));
    phases.push({ phase, ...result });
  }
  return { phases };
}

async function main() {
  const requested = process.argv[2];
  const selected = targets.filter(name => requested === "all" || requested === name);
  if (process.argv.length !== 3 || !selected.length) {
    throw Error("Usage: npm run measure -- " + [...targets, "all"].join("|"));
  }
  const id = new Date().toISOString().replace(/[-:]/g, "").replace("T", "-").slice(0, 15) + "-" + randomUUID().slice(0, 8);
  for (const name of selected) {
    const info = metadata(name);
    const target = join("measurements", id, name);
    const partial = target + ".partial";
    const runs = [];
    for (let i = 1; i <= config.runs[name]; i++) {
      const dir = join(partial, "run-" + String(i).padStart(2, "0"));
      const startedAt = new Date().toISOString();
      console.log("Recording", dir);
      const result = await run(name, dir);
      runs.push({ startedAt, ...result });
    }
    await save(partial, "metadata", { ...info, runs, finishedAt: new Date().toISOString() });
    await rename(partial, target);
    console.log("Saved", target);
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
