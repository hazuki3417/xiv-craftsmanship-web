#!/usr/bin/env bash
set -euo pipefail

node -e 'if (Number(process.versions.node.split(".")[0]) !== 26) { console.error("VRT requires Node.js 26; got " + process.version); process.exit(1) }'
expected="$(node scripts/vrt/playwright-version.cjs)"
if [[ "${VRT_PLAYWRIGHT_VERSION:-}" != "$expected" ]]; then
  echo "VRT image version must match locked Playwright $expected; got ${VRT_PLAYWRIGHT_VERSION:-unset}" >&2
  exit 1
fi
npm ci
node -e 'const expected = process.env.VRT_PLAYWRIGHT_VERSION; for (const name of ["playwright", "@playwright/test", "playwright-core"]) { const actual = require(name + "/package.json").version; if (actual !== expected) { console.error(name + " version mismatch: " + actual + " != " + expected); process.exit(1) } }'
if [[ "${VRT_UPDATE:-}" == "1" ]]; then
  npm run test:visual:update -- "$@"
else
  npm run test:visual -- "$@"
fi
