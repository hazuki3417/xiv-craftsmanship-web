import { execFileSync } from "node:child_process";
import { cp, readdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { createRequire } from "node:module";
import { config } from "../config.mjs";

export async function bundle(dir) {
  const require = createRequire(join(config.subjectDir, "package.json"));
  // Resolve from the subject's own node_modules, not the measurement checkout.
  const cli = join(config.subjectDir, "node_modules/next/dist/bin/next");
  const source = join(config.subjectDir, ".next/diagnostics/analyze");
  const next = require(join(config.subjectDir, "node_modules/next/package.json")).version;
  await rm(source, { recursive: true, force: true });
  execFileSync(process.execPath, [cli, "experimental-analyze", "--output"], {
    cwd: config.subjectDir, stdio: "inherit",
  });
  if (!(await readdir(source)).length) throw Error("Missing bundle analysis");
  await cp(source, join(dir, "analyze"), { recursive: true });
  return { next, source: "subject checkout" };
}
