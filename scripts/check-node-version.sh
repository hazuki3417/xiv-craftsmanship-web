#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
if (( $# > 1 )); then
  echo "Usage: bash scripts/check-node-version.sh [--reuse-runtime-image]" >&2
  exit 2
fi
reuse="${1:-}"
if [[ -n "$reuse" && "$reuse" != "--reuse-runtime-image" ]]; then
  echo "Unknown option: $reuse" >&2
  exit 2
fi

# Parse JSON with jq; validate the supported single-major range in Bash.
range=$(jq -er '.engines.node | strings' package.json)
pattern='^>=([1-9][0-9]*)\.0\.0 <([1-9][0-9]*)
dockerfile=docker/xiv-craftsmanship-web/Dockerfile
builder=xiv-craftsmanship-web:ci-builder
runtime=xiv-craftsmanship-web:ci

docker build --target builder -f "$dockerfile" -t "$builder" .
if [[ "$reuse" != "--reuse-runtime-image" ]]; then
  docker build -f "$dockerfile" -t "$runtime" .
fi

for image in "$builder" "$runtime"; do
  actual=$(docker run --rm --entrypoint node "$image" -p 'process.versions.node.split(".")[0]')
  if [[ "$actual" != "$expected" ]]; then
    echo "$image: expected Node.js $expected, got $actual" >&2
    exit 1
  fi
  echo "$image: Node.js $actual matches policy"
done

if [[ ! "$range" =~ $pattern ]]; then
  echo "Unsupported engines.node range: $range" >&2
  exit 1
fi
expected="${BASH_REMATCH[1]}"
upper="${BASH_REMATCH[2]}"
if (( upper != expected + 1 )); then
  echo "engines.node must describe a single major version: $range" >&2
  exit 1
fi
dockerfile=docker/xiv-craftsmanship-web/Dockerfile
builder=xiv-craftsmanship-web:ci-builder
runtime=xiv-craftsmanship-web:ci

docker build --target builder -f "$dockerfile" -t "$builder" .
if [[ "$reuse" != "--reuse-runtime-image" ]]; then
  docker build -f "$dockerfile" -t "$runtime" .
fi

for image in "$builder" "$runtime"; do
  actual=$(docker run --rm --entrypoint node "$image" -p 'process.versions.node.split(".")[0]')
  if [[ "$actual" != "$expected" ]]; then
    echo "$image: expected Node.js $expected, got $actual" >&2
    exit 1
  fi
  echo "$image: Node.js $actual matches policy"
done
