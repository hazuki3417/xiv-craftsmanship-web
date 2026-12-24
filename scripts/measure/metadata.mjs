import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { arch, cpus, platform, release, totalmem } from "node:os";
import { config } from "./config.mjs";

function read(command, ...args) {
  try {
    return execFileSync(command, args, { encoding: "utf8", timeout: 5000, stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return null;
  }
}

function gitInfo(dir) {
  const status = read("git", "-C", dir, "status", "--porcelain");
  return {
    sha: read("git", "-C", dir, "rev-parse", "HEAD"),
    branch: read("git", "-C", dir, "branch", "--show-current"),
    dirty: status === null ? null : Boolean(status),
  };
}

function integrationImages() {
  const compose = ["compose", "-p", "craftsmanship-integration", "-f", "compose.tasks.yaml", "--profile", "integration"];
  const localWeb = process.env.MEASURE_LOCAL_WEB === "1";
  if (localWeb) compose.push("-f", "compose.override.web-local.yaml");
  const images = ["db", "api", "web"].map(service => {
    const id = read("docker", ...compose, "ps", "-q", service);
    if (!id) return null;
    const info = read("docker", "inspect", "--format", "{{.Config.Image}} {{.Image}}", id);
    if (!info) return null;
    const [image, imageId] = info.split(" ");
    const digests = read("docker", "image", "inspect", "--format", "{{json .RepoDigests}}", imageId);
    return { service, image, imageId, digests: digests ? JSON.parse(digests) : null,
      ...(localWeb && service === "web" ? { source: "local-build" } : {}) };
  });
  return images.every(Boolean) ? images : null;
}

export function metadata(measurement) {
  const cpu = cpus();
  return {
    startedAt: new Date().toISOString(), config, measurement,
    git: gitInfo(process.cwd()),
    subjectGit: gitInfo(config.subjectDir),
    workflow: process.env.GITHUB_RUN_ID ? {
      runId: process.env.GITHUB_RUN_ID,
      runAttempt: process.env.GITHUB_RUN_ATTEMPT,
    } : null,
    images: measurement === "bundle" || process.env.MEASURE_BASE_URL ? null : integrationImages(),
    host: { os: platform(), release: release(), arch: arch(), cpu: cpu[0]?.model, cores: cpu.length, memory: totalmem() },
    node: process.version, playwright: createRequire(import.meta.url)("playwright/package.json").version,
    cache: measurement === "network" ? "fresh, reload, interact" : measurement === "bundle" ? null : "fresh per scenario",
    throttling: measurement === "lighthouse" ? "simulate" : false,
  };
}
