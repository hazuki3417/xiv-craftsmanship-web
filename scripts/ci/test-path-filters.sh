#!/usr/bin/env bash
set -euo pipefail
root=$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp/.github/config" "$tmp/scripts/ci" "$tmp/src"
cp "$root/.github/config/path-filters.json" "$tmp/.github/config/"
cp "$root/scripts/ci/"{detect-changes,check-gate-results}.sh "$tmp/scripts/ci/"
printf 'export {}\n' > "$tmp/src/existing.ts"
cd "$tmp"
git init -q
git config user.name 'CI regression test'
git config user.email 'ci@example.invalid'
git add .
git commit -qm base
base=$(git rev-parse HEAD)

reset_case() {
  git reset --hard -q "$base"
  git clean -fdq
}
assert_plan() {
  local label=$1 assertion=$2 plan
  plan=$(bash scripts/ci/detect-changes.sh "$base" HEAD)
  if ! jq -e "$assertion" <<< "$plan" >/dev/null; then
    printf 'Unexpected plan for %s: %s\n' "$label" "$plan" >&2
    exit 1
  fi
  printf 'PASS: %s\n' "$label"
}
check() {
  local file=$1 assertion=$2
  reset_case
  mkdir -p "$(dirname "$file")"
  printf 'test\n' >> "$file"
  git add -- "$file"
  git commit -qm case
  assert_plan "$file" "$assertion"
}
check src/a.ts '.lint.mode == "changed" and .typecheck and .["unit-test"] and .build and .interaction and .vrt and (.["container-validation"]|not)'
check 'src/a b.tsx' '.lint.mode == "changed" and .lint.files == ["src/a b.tsx"]'
check src/a.test.ts '.typecheck and .["unit-test"] and (.build|not) and (.interaction|not) and (.vrt|not)'
check src/a.stories.tsx '.interaction and .vrt and .["unit-test"] and (.build|not)'
check src/openapi/a.ts '.lint.mode == "skip" and .typecheck and .["unit-test"]'
check src/a.css '.build and .interaction and .vrt and (.["unit-test"]|not)'
check schemas/a.json '.typecheck and (.build|not) and (.["unit-test"]|not) and (.interaction|not) and (.vrt|not)'
check orval.config.js '.typecheck and (.["unit-test"]|not) and (.build|not)'
check tsconfig.json '.typecheck and .["unit-test"] and .build and .interaction and .vrt and (.["container-validation"]|not)'
check docker/Dockerfile '.["container-validation"] and (.build|not)'
check compose.yaml '.lint.mode == "skip" and .["container-validation"] and ([.typecheck,.["unit-test"],.build,.interaction,.vrt]|all(. == false))'
check compose.override.yaml '.lint.mode == "skip" and .["container-validation"] and ([.typecheck,.["unit-test"],.build,.interaction,.vrt]|all(. == false))'
check compose.tasks.yaml '.lint.mode == "skip" and .["container-validation"] and ([.typecheck,.["unit-test"],.build,.interaction,.vrt]|all(. == false))'
check compose.tasks.override.yaml '.lint.mode == "skip" and .["container-validation"] and ([.typecheck,.["unit-test"],.build,.interaction,.vrt]|all(. == false))'
check compose.tasks.vrt.yaml '.lint.mode == "skip" and .vrt and ([.typecheck,.["unit-test"],.build,.interaction,.["container-validation"]]|all(. == false))'
check package-lock.json '.lint.mode == "full" and .["container-validation"] and .build and .interaction and .vrt'
check tests/vrt/baselines/a.png '.vrt and (.interaction|not) and (.build|not)'
check vitest.storybook.config.ts '.interaction and .typecheck and (.vrt|not)'
check README.md '.lint.mode == "skip" and ([.build,.typecheck,.["unit-test"],.["container-validation"],.interaction,.vrt]|all(. == false))'
check mystery.txt '.lint.mode == "full" and (.unknown == ["mystery.txt"]) and .["container-validation"] and .vrt'
check .github/workflows/quality-gate.yml '.lint.mode == "full" and .vrt'
reset_case
git rm -q src/existing.ts
git commit -qm deletion
assert_plan deletion '.lint.mode == "skip" and .typecheck and .build and .["unit-test"]'
reset_case
git mv src/existing.ts 'src/renamed file.ts'
git commit -qm rename
assert_plan rename '.lint.mode == "changed" and .lint.files == ["src/renamed file.ts"]'
reset_case
assert_plan empty-diff '.lint.mode == "full" and .["container-validation"] and .vrt'
if bash scripts/ci/detect-changes.sh invalid-ref HEAD; then exit 1; fi
printf '{invalid' > .github/config/path-filters.json
if bash scripts/ci/detect-changes.sh; then exit 1; fi
reset_case
jq 'del(.typecheck)' .github/config/path-filters.json > missing.json
mv missing.json .github/config/path-filters.json
if bash scripts/ci/detect-changes.sh; then exit 1; fi
reset_case
jq '.lint.include=["["]' .github/config/path-filters.json > invalid.json
mv invalid.json .github/config/path-filters.json
if bash scripts/ci/detect-changes.sh; then exit 1; fi
reset_case
bash scripts/ci/detect-changes.sh > plan.json
jq -e '.lint.mode == "full" and (del(.unknown,.lint)|all(. == true))' plan.json >/dev/null
jq '{detect:{result:"success"}} + (del(.unknown,.lint)|map_values({result:"success"})) + {lint:{result:"success"}}' plan.json > needs.json
bash scripts/ci/check-gate-results.sh plan.json needs.json
for result in skipped failure cancelled; do
  jq --arg result "$result" '.build.result=$result' needs.json > bad.json
  if bash scripts/ci/check-gate-results.sh plan.json bad.json; then exit 1; fi
done
jq '.detect.result="failure"' needs.json > bad.json
if bash scripts/ci/check-gate-results.sh plan.json bad.json; then exit 1; fi
jq 'del(.build)' needs.json > bad.json
if bash scripts/ci/check-gate-results.sh plan.json bad.json; then exit 1; fi
jq '.build=false' plan.json > skip.json
if bash scripts/ci/check-gate-results.sh skip.json needs.json; then exit 1; fi
jq '.build.result="skipped"' needs.json > skipped.json
bash scripts/ci/check-gate-results.sh skip.json skipped.json
echo 'CI filter and aggregate regression tests passed.'
