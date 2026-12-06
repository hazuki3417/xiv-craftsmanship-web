import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

mkdirSync("public", { recursive: true });
const msw = JSON.parse(readFileSync("node_modules/msw/package.json", "utf8"));
const cli = typeof msw.bin === "string" ? msw.bin : msw.bin.msw;
const init = spawnSync(process.execPath, [resolve("node_modules/msw", cli), "init", "public", "--no-save"], { stdio: "inherit" });
if (init.error || init.status !== 0) process.exit(init.status ?? 1);
const child = spawn(process.execPath, [resolve("node_modules/next/dist/bin/next"), "dev", "--port", "3001", ...process.argv.slice(2)], {
  stdio: "inherit",
  env: { ...process.env, NEXT_PUBLIC_API_MOCK: "1" },
});
child.on("error", error => { console.error(error); process.exitCode = 1; });
child.on("exit", code => { process.exitCode = code ?? 0; });
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => child.kill(signal));
