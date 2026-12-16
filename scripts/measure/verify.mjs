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
