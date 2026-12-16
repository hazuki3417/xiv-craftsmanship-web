import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { arch, cpus, platform, release, totalmem } from "node:os";
import { config } from "./config.ts";

function read(command: string, ...args: string[]) {
  try {
    return execFileSync(command, args, { encoding: "utf8", timeout: 5000, stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return null;
  }
}

function integrationImages() {
  const ids = read("docker", "compose", "-p", "craftsmanship-integration", "-f", "compose.integration.yaml", "ps", "-q");
  if (!ids) return null;
  return ids.split("\n").map(id => {
    const info = read("docker", "inspect", "--format", "{{.Config.Image}} {{.Image}}", id);
    if (!info) return null;
    const [image, imageId] = info.split(" ");
    const digests = read("docker", "image", "inspect", "--format", "{{json .RepoDigests}}", imageId);
    return { image, imageId, digests: digests ? JSON.parse(digests) : null };
  });
}

export function metadata(measurement: keyof typeof config.runs) {
  const cpu = cpus();
  const status = read("git", "status", "--porcelain");
  return {
    startedAt: new Date().toISOString(), config, measurement,
    git: { sha: read("git", "rev-parse", "HEAD"), branch: read("git", "branch", "--show-current"),
      dirty: status === null ? null : Boolean(status) },
    images: measurement === "bundle" || process.env.MEASURE_BASE_URL ? null : integrationImages(),
    host: { os: platform(), release: release(), arch: arch(), cpu: cpu[0]?.model, cores: cpu.length, memory: totalmem() },
    node: process.version, playwright: createRequire(import.meta.url)("playwright/package.json").version,
    cache: measurement === "network" ? "fresh, reload, interact" : measurement === "bundle" ? null : "fresh per scenario",
    throttling: measurement === "lighthouse" ? "simulate" : false,
  };
}
