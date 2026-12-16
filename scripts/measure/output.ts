import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

export async function save(dir: string, name: string, data: unknown) {
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, name + ".json"), JSON.stringify(data) + "\n", { flag: "wx", mode: 0o600 });
}
