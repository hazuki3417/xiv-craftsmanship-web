// Validate structure only. No performance thresholds or report aggregation.
import assert from "node:assert/strict";
import { globSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { config } from "./config.mjs";

const target = process.argv[2];
assert(Object.hasOwn(config.runs, target));
const [root] = globSync("measurements/*/" + target).sort().reverse();
assert(root, "Missing output for " + target);
const json = (...parts) => JSON.parse(readFileSync(join(root, ...parts), "utf8"));
const metadata = json("metadata.json");
assert.equal(metadata.measurement, target);
assert.equal(metadata.runs.length, config.runs[target]);
if (process.env.MEASURE_SUBJECT_SHA) {
  assert.equal(metadata.git.sha, process.env.GITHUB_SHA);
  assert.equal(metadata.subjectGit.sha, process.env.MEASURE_SUBJECT_SHA);
  assert.equal(metadata.workflow.runId, process.env.GITHUB_RUN_ID);
  if (target === "bundle") {
    assert.equal(metadata.images, null);
    const next = JSON.parse(readFileSync(join(config.subjectDir, "node_modules/next/package.json"), "utf8"));
    for (const run of metadata.runs) {
      assert.equal(run.next, next.version);
      assert.equal(run.source, "subject checkout");
    }
  } else {
    assert.equal(process.env.MEASURE_LOCAL_WEB, "1");
    assert.equal(metadata.images.length, 3);
    for (const service of ["db", "api", "web"]) {
      const image = metadata.images.find(value => value.service === service);
      assert(image, "Missing image for " + service);
      assert.match(image.imageId, /^sha256:[0-9a-f]{64}$/);
      if (service === "web") {
        assert.equal(image.source, "local-build");
        assert.equal(image.image, process.env.MEASURE_WEB_IMAGE);
        assert.equal(image.imageId, process.env.MEASURE_WEB_IMAGE_ID);
      } else {
        assert.equal(image.image, "ghcr.io/hazuki3417/xiv-craftsmanship-" + service + ":" +
          process.env[service.toUpperCase() + "_TAG"]);
        assert(image.digests?.some(digest => /@sha256:[0-9a-f]{64}$/.test(digest)));
      }
    }
  }
}
for (let i = 1; i <= metadata.runs.length; i++) {
  const dir = "run-" + String(i).padStart(2, "0");
  if (target === "network") {
    for (const phase of ["initial-load", "reload", "interaction"]) {
      const events = json(dir, phase + ".json");
      assert(events.some(e => e.method === "Network.loadingFinished"));
      if (phase === "interaction") assert(events.some(e => e.params.request?.url.includes("/api/recipe/")));
      else assert(events.some(e => e.method === "Page.loadEventFired"));
    }
  } else if (target === "memory") {
    for (const name of ["initial", "after-1", "after-6"]) {
      const data = json(dir, name + ".heapsnapshot");
      assert(data.snapshot.meta.node_fields.includes("self_size") && data.nodes.length && data.edges.length);
    }
  } else if (target === "bundle") {
    assert(readdirSync(join(root, dir, "analyze")).length);
  } else if (target === "lighthouse") {
    for (const device of ["desktop", "mobile"]) {
      const { audits } = json(dir, device + ".json");
      for (const key of ["first-contentful-paint", "largest-contentful-paint", "cumulative-layout-shift",
        "total-blocking-time", "speed-index"]) {
        assert(Number.isFinite(audits[key]?.numericValue), device + " missing " + key);
      }
      console.log("Verified core Lighthouse fields", dir, device);
    }
  } else {
    for (const phase of ["initial-load", "interaction"]) {
      const data = json(dir, phase + ".json");
      if (target === "coverage") assert(data.js.result.length && data.css.ruleUsage.length);
      else {
        const names = new Set(data.traceEvents.map(e => e.name));
        for (const field of ["RunTask", "Layout", "Paint", "FunctionCall", "firstContentfulPaint",
          "largestContentfulPaint::Candidate", "MarkDOMContent", "MarkLoad"]) {
          assert(names.has(field), phase + " missing trace event " + field);
        }
        if (phase === "interaction") {
          assert(data.traceEvents.some(e => e.name === "EventTiming" && e.args?.data?.interactionId),
            "Missing interaction ID");
        }
      }
    }
  }
}
console.log("Verified", root);
