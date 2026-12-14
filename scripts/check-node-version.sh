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

expected=$(python3 -c 'import json,re; s=json.load(open("package.json"))["engines"]["node"]; m=re.fullmatch(r">=(\d+)\.0\.0 <(\d+)",s); assert m and int(m[2]) == int(m[1])+1; print(m[1])')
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
