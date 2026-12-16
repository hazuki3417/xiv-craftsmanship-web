import { execFileSync } from "node:child_process";
import { mkdtempSync, cpSync, rmSync, existsSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

// Compare the generated files as Git would stage them for a generation PR.
// Use a temporary index so the caller's staged changes are never modified.
const output = "src/openapi";
const temp = mkdtempSync(join(tmpdir(), "openapi-check-"));
const snapshot = join(temp, "original");
const existed = existsSync(output);
const env = { ...process.env, GIT_INDEX_FILE: resolve(temp, "index") };
const git = (args) => execFileSync("git", args, { env, encoding: "utf8" });
function files(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? files(join(dir, entry.name)) : [join(dir, entry.name)]
  );
}
try {
  if (existed) cpSync(output, snapshot, { recursive: true });
  git(["read-tree", "HEAD"]);
  execFileSync("npm", ["run", "codegen:openapi"], { stdio: "inherit", shell: process.platform === "win32" });
  const actual = files(output);
  git(["add", "-f", "-A", "--", output + "/"]);
  const differences = git(["diff", "--cached", "--name-only", "-z", "--", output + "/"]).split("\0").filter(Boolean);
  if (!actual.length || differences.length) {
    console.error("OpenAPI generated code is out of date. Run npm run codegen:openapi.");
    for (const path of differences) console.error(path);
    process.exitCode = 1;
  }
} finally {
  rmSync(output, { recursive: true, force: true });
  if (existed) cpSync(snapshot, output, { recursive: true });
  rmSync(temp, { recursive: true, force: true });
}
