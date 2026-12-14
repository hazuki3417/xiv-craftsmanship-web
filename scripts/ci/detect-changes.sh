#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/../.."
if (( $# != 2 )); then
  echo "Usage: bash scripts/ci/detect-changes.sh <base-ref> <head-ref>" >&2
  exit 2
fi
command -v jq >/dev/null || { echo 'Required command not found: jq' >&2; exit 1; }
base=$(git rev-parse --verify --end-of-options "$1^{commit}")
head=$(git rev-parse --verify --end-of-options "$2^{commit}")
merge_base=$(git merge-base "$base" "$head")
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
git diff --no-renames --name-only -z "$merge_base" "$head" -- > "$tmp/all"
git diff --no-renames --name-only -z --diff-filter=ACMT "$merge_base" "$head" -- > "$tmp/existing"

# Rules are jq regular expressions, not GitHub Actions globs.
jq -n --slurpfile config .github/config/path-filters.json \
  --rawfile all "$tmp/all" --rawfile existing "$tmp/existing" '
  def paths: split("\u0000") | map(select(length > 0));
  def patterns: type == "array" and all(.[]; type == "string" and length > 0);
  def matches($rules): . as $path | any($rules[]; . as $rule | $path | test($rule));
  (if ($config | length) != 1 then error("Expected one filter configuration") else $config[0] end) as $c
  | ($c | del(.all, .lint) | to_entries) as $checks
  | if (($c.all | patterns) and ($c.lint.include | patterns) and
        ($c.lint.exclude | patterns) and ($c.lint.full | patterns) and
        ($c | has("docker-build") and has("typecheck") and has("unit-test")) and
        all($checks[]; (.value.include | patterns) and (.value.exclude | patterns)))
    then . else error("Invalid filter configuration") end
  | [$c.all[], $c.lint.include[], $c.lint.exclude[], $c.lint.full[],
     ($checks[].value | .include[], .exclude[])] as $rules
  | reduce $rules[] as $rule (true; ("" | test($rule)) as $valid | .)
  | ($all | paths) as $changed
  | ($existing | paths) as $present
  | any($changed[]; matches($c.all)) as $full
  | ($present | map(select(matches($c.lint.include) and (matches($c.lint.exclude) | not)))) as $lint_files
  | {
      lint: {
        mode: (if $full or any($changed[]; matches($c.lint.full)) then "full"
               elif ($lint_files | length) > 0 then "changed" else "skip" end),
        files: $lint_files
      }
    } + (reduce $checks[] as $check ({};
      .[$check.key] = ($full or any($changed[];
        matches($check.value.include) and (matches($check.value.exclude) | not)))))'
