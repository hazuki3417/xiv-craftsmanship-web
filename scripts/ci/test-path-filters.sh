#!/usr/bin/env bash
set -euo pipefail
root=$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp/.github/config" "$tmp/scripts/ci"
cp "$root/.github/config/path-filters.json" "$tmp/.github/config/"
cp "$root/scripts/ci/"{detect-changes,check-gate-results}.sh "$tmp/scripts/ci/"
cd "$tmp"
git init -q
git config user.name 'CI regression test'
git config user.email 'ci@example.invalid'
git add .
git commit -qm base
base=$(git rev-parse HEAD)

check() {
  local file=$1 assertion=$2
  git reset --hard -q "$base"
  git clean -fdq
  mkdir -p "$(dirname "$file")"
  printf 'test\n' >> "$file"
  git add -- "$file"
  git commit -qm case
  local plan
  plan=$(bash scripts/ci/detect-changes.sh "$base" HEAD)
  if ! jq -e "$assertion" <<< "$plan" >/dev/null; then
    printf 'Unexpected plan for %s: %s\n' "$file" "$plan" >&2
    exit 1
  fi
}
check src/a.ts '.lint.mode == "changed" and .typecheck and .["unit-test"] and .build and .interaction and .vrt and (.["docker-build"]|not) and (.["ghcr-build"]|not)'
check src/a.test.ts '.typecheck and .["unit-test"] and (.build|not) and (.interaction|not) and (.vrt|not)'
check src/a.stories.tsx '.interaction and .vrt and .["unit-test"] and (.build|not)'
check src/openapi/a.ts '.lint.mode == "skip" and .typecheck and .["unit-test"]'
check src/a.css '.build and .interaction and .vrt and (.["unit-test"]|not)'
check schemas/a.json '.typecheck and (.build|not) and (.["unit-test"]|not) and (.interaction|not) and (.vrt|not)'
check docker/Dockerfile '.["docker-build"] and .["ghcr-build"] and (.build|not)'
check package-lock.json '.lint.mode == "full" and .["docker-build"] and .["ghcr-build"] and .build and .interaction and .vrt'
check tests/vrt/baselines/a.png '.vrt and (.interaction|not) and (.build|not)'
check vitest.storybook.config.ts '.interaction and .typecheck and (.vrt|not)'
check README.md '.lint.mode == "skip" and ([.build,.typecheck,.["unit-test"],.["docker-build"],.["ghcr-build"],.interaction,.vrt,.["workflow-validation"]]|all(. == false))'
check mystery.txt '.lint.mode == "full" and (.unknown == ["mystery.txt"]) and .["docker-build"] and .vrt'
check scripts/ci/detect-changes.sh '.lint.mode == "full" and .["workflow-validation"] and .vrt'
git reset --hard -q "$base"
bash scripts/ci/detect-changes.sh > plan.json
jq '{detect:{result:"success"}} + (del(.unknown,.lint)|map_values({result:"success"})) + {lint:{result:"success"}}' plan.json > needs.json
bash scripts/ci/check-gate-results.sh plan.json needs.json
for result in skipped failure cancelled; do
  jq --arg result "$result" '.build.result=$result' needs.json > bad.json
  if bash scripts/ci/check-gate-results.sh plan.json bad.json; then exit 1; fi
done
jq '.detect.result="failure"' needs.json > bad.json
if bash scripts/ci/check-gate-results.sh plan.json bad.json; then exit 1; fi
jq '.build=false' plan.json > skip.json
if bash scripts/ci/check-gate-results.sh skip.json needs.json; then exit 1; fi
jq '.build.result="skipped"' needs.json > skipped.json
bash scripts/ci/check-gate-results.sh skip.json skipped.json
echo 'CI filter and aggregate regression tests passed.'
