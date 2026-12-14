#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../.."
command -v jq >/dev/null || { echo 'Required command not found: jq' >&2; exit 1; }
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
case $# in
  0) force=true; : > "$tmp/all"; : > "$tmp/existing" ;;
  2)
    force=false
    base=$(git rev-parse --verify --end-of-options "$1^{commit}")
    head=$(git rev-parse --verify --end-of-options "$2^{commit}")
    merge_base=$(git merge-base "$base" "$head")
    git diff --no-renames --name-only -z "$merge_base" "$head" -- > "$tmp/all"
    git diff --no-renames --name-only -z --diff-filter=ACMT "$merge_base" "$head" -- > "$tmp/existing"
    ;;
  *) echo 'Usage: bash scripts/ci/detect-changes.sh [base-ref head-ref]' >&2; exit 2 ;;
esac
jq -ce -n --slurpfile config .github/config/path-filters.json --argjson force "$force" \
  --rawfile all "$tmp/all" --rawfile existing "$tmp/existing" '
  def paths: split("\u0000") | map(select(length > 0));
  def patterns: type == "array" and all(.[]; type == "string" and length > 0);
  def matches($rules): . as $path | any($rules[]; . as $rule | $path | test($rule));
  def selected($rule): matches($rule.include) and (matches($rule.exclude) | not);
  (if ($config | length) != 1 then error("Expected one configuration") else $config[0] end) as $c
  | ($c | del(.all, .ignored, .lint) | to_entries) as $checks
  | ["build","docker-build","ghcr-build","interaction","typecheck","unit-test","vrt","workflow-validation"] as $required
  | if (($c.all | patterns) and ($c.ignored | patterns) and ($c.lint.include | patterns) and
        ($c.lint.exclude | patterns) and ($c.lint.full | patterns) and
        ([$checks[].key] | sort) == $required and
        all($checks[]; (.value.include | patterns) and (.value.exclude | patterns)))
    then . else error("Invalid filter configuration") end
  | [$c.all[], $c.ignored[], $c.lint.include[], $c.lint.exclude[], $c.lint.full[],
     ($checks[].value | .include[], .exclude[])] as $rules
  | reduce $rules[] as $rule (true; ("" | test($rule)) as $valid | .)
  | ($all | paths) as $changed
  | ($existing | paths) as $present
  | ($changed | map(select((matches($c.ignored) or matches($c.all) or matches($c.lint.full) or
       selected($c.lint) or (. as $path | any($checks[]; .value as $r | $path | selected($r)))) | not))) as $unknown
  | ($force or ($changed | length == 0) or ($unknown | length > 0) or any($changed[]; matches($c.all))) as $full
  | ($present | map(select(selected($c.lint)))) as $lint_files
  | {lint: {mode: (if $full or any($changed[]; matches($c.lint.full)) then "full"
                  elif ($lint_files | length) > 0 then "changed" else "skip" end), files: $lint_files},
     unknown: $unknown}
    + (reduce $checks[] as $check ({}; .[$check.key] = ($full or any($changed[]; selected($check.value)))))'
