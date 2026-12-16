import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { config } from "../config.ts";

export async function lighthouse(dir: string) {
  const version = "13.5.0";
  const browsers: Record<string, string> = {};
  for (const device of ["desktop", "mobile"]) {
    const file = join(dir, device + ".json");
    execFileSync("npm", [
      "exec", "--yes", "--package=lighthouse@" + version, "--", "lighthouse", config.baseURL,
      ...(device === "desktop" ? ["--preset=desktop"] : []),
      "--only-categories=performance", "--throttling-method=simulate", "--chrome-flags=--headless",
      "--output=json", "--output-path=" + file,
    ], { stdio: "inherit" });
    const report = JSON.parse(await readFile(file, "utf8"));
    if (report.runtimeError || report.categories?.performance?.score == null ||
        report.configSettings?.formFactor !== device) throw Error("Incomplete Lighthouse report: " + device);
    browsers[device] = report.userAgent;
  }
  return { version, browsers };
}
