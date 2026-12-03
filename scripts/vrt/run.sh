#!/usr/bin/env bash
set -euo pipefail

node -e 'if (Number(process.versions.node.split(".")[0]) !== 24) { console.error("VRT requires Node.js 24; got " + process.version); process.exit(1) }'
node -e 'const lock = require("./package-lock.json"); if (lock.packages["node_modules/playwright"].version !== "1.64.1") { console.error("VRT requires Playwright 1.64.1"); process.exit(1) }'
npm ci
if [[ "${VRT_UPDATE:-}" == "1" ]]; then
  npm run test:visual:update
else
  npm run test:visual
fi
