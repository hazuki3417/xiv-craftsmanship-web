#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/../.."
VRT_PLAYWRIGHT_VERSION="$(node scripts/vrt/playwright-version.cjs)"
export VRT_PLAYWRIGHT_VERSION
exec docker compose --profile vrt "$@"
