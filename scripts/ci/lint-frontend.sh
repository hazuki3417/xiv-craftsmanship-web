#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/../.."

case $# in
  0) exec npm run check:lint ;;
  2) ;;
  *) echo "Usage: bash scripts/ci/lint-frontend.sh [base-ref head-ref]" >&2; exit 2 ;;
esac

base=$(git rev-parse --verify "$1^{commit}")
head=$(git rev-parse --verify "$2^{commit}")
merge_base=$(git merge-base "$base" "$head")
changes=$(mktemp)
trap 'rm -f "$changes"' EXIT

git diff --no-renames --name-only -z "$merge_base" "$head" -- > "$changes"
while IFS= read -r -d '' file; do
  case "$file" in
    biome.json|package.json|package-lock.json|.github/workflows/frontend-lint.yml|.github/actions/setup-project/*|scripts/ci/lint-frontend.sh|.github/workflows/quality-gate.yml|.github/config/path-filters.json|scripts/ci/detect-changes.sh|scripts/ci/check-gate-results.sh)
      echo "Full lint required by: $file"
      npm run check:lint
      exit 0
      ;;
  esac
done < "$changes"

# Only paths that exist in the PR head can be linted; deletions are excluded.
git diff --no-renames --name-only -z --diff-filter=ACMT "$merge_base" "$head" -- > "$changes"
files=()
while IFS= read -r -d '' file; do
  case "$file" in
    src/openapi/*) ;;
    src/*.ts|src/*.tsx)
      if [[ ! -f "$file" ]]; then
        echo "Expected changed file is missing from the checkout: $file" >&2
        exit 1
      fi
      files+=("$file")
      ;;
  esac
done < "$changes"

if (( ${#files[@]} == 0 )); then
  echo "No changed frontend TypeScript files to lint."
  exit 0
fi
printf 'Linting changed frontend files:\n'
printf '  %s\n' "${files[@]}"
npm exec -- biome lint "${files[@]}"
