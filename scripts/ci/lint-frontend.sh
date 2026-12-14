#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/../.."
case $# in
  0) exec npm run check:lint ;;
  2) ;;
  *) echo "Usage: bash scripts/ci/lint-frontend.sh [base-ref head-ref]" >&2; exit 2 ;;
esac

plan=$(bash scripts/ci/detect-changes.sh "$1" "$2")
mode=$(jq -er '.lint.mode' <<< "$plan")
case "$mode" in
  full) exec npm run check:lint ;;
  skip) echo 'No changed frontend TypeScript files to lint.'; exit 0 ;;
  changed) ;;
  *) echo "Invalid lint mode: $mode" >&2; exit 1 ;;
esac

changes=$(mktemp)
trap 'rm -f "$changes"' EXIT
jq -j '.lint.files[] | ., "\u0000"' <<< "$plan" > "$changes"
files=()
while IFS= read -r -d '' file; do
  if [[ ! -f "$file" ]]; then
    echo "Expected changed file is missing from the checkout: $file" >&2
    exit 1
  fi
  files+=("$file")
done < "$changes"
if (( ${#files[@]} == 0 )); then
  echo 'Changed lint mode requires at least one file.' >&2
  exit 1
fi
printf 'Linting changed frontend files:\n'
printf '  %s\n' "${files[@]}"
npm exec -- biome lint "${files[@]}"
