import { execFileSync } from "node:child_process";
import { cp, readdir } from "node:fs/promises";
import { join } from "node:path";
import { createRequire } from "node:module";

export async function bundle(dir: string) {
  const require = createRequire(import.meta.url);
  const cli = require.resolve("next/dist/bin/next");
  const source = ".next/diagnostics/analyze";
  execFileSync(process.execPath, [cli, "experimental-analyze", "--output"], { stdio: "inherit" });
  if (!(await readdir(source)).length) throw Error("Missing bundle analysis");
  await cp(source, join(dir, "analyze"), { recursive: true });
  return { next: require("next/package.json").version, source: "local checkout" };
}
