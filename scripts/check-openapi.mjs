import { execFileSync } from "node:child_process";
import { mkdtempSync, cpSync, rmSync, existsSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Compare against the working tree's committed/generated files without leaving changes.
const output = "src/openapi";
const temp = mkdtempSync(join(tmpdir(), "openapi-check-"));
const snapshot = join(temp, "original");
const existed = existsSync(output);
function files(dir, prefix = "") {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = prefix + entry.name;
    return entry.isDirectory() ? files(join(dir, entry.name), path + "/") : [path];
  });
}
try {
  if (existed) cpSync(output, snapshot, { recursive: true });
  execFileSync("npm", ["run", "codegen:openapi"], { stdio: "inherit", shell: process.platform === "win32" });
  const original = new Set(files(snapshot));
  const actual = new Set(files(output));
  const differences = [...new Set([...original, ...actual])].sort().filter((path) =>
    !original.has(path) || !actual.has(path) || !readFileSync(join(snapshot, path)).equals(readFileSync(join(output, path)))
  );
  if (!actual.size || differences.length) {
    console.error("OpenAPI generated code is out of date. Run npm run codegen:openapi.");
    for (const path of differences) console.error(path);
    process.exitCode = 1;
  }
} finally {
  rmSync(output, { recursive: true, force: true });
  if (existed) cpSync(snapshot, output, { recursive: true });
  rmSync(temp, { recursive: true, force: true });
}
