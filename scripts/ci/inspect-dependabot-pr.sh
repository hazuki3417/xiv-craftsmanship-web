#!/usr/bin/env bash
set -euo pipefail
if (( $# != 2 )) || [[ ! "$1" =~ ^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$ || ! "$2" =~ ^[1-9][0-9]*$ ]]; then
  echo 'Usage: inspect-dependabot-pr.sh <owner/repo> <PR number>' >&2
  exit 2
fi
repo=$1 number=$2
script_dir=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
pr=$(gh api "repos/$repo/pulls/$number")
jq -e '.state == "open" and .base.ref == "develop" and (.head.sha|test("^[a-f0-9]{40}$")) and (.base.sha|test("^[a-f0-9]{40}$"))' <<< "$pr" >/dev/null
head=$(jq -r '.head.sha' <<< "$pr")
base=$(jq -r '.base.sha' <<< "$pr")
bot=$(jq -r '.user.login == "dependabot[bot]"' <<< "$pr")
finish() {
  jq -cn --argjson number "$number" --arg head "$head" --arg base "$base" --argjson bot "$bot" --argjson classification "$1" \
    '{number:$number,head:$head,base:$base,bot:$bot} + $classification'
  exit 0
}
manual() { finish "$(jq -cn --arg reason "$1" '{eligible:false,reasons:[$reason]}')"; }
[[ "$bot" == true ]] || manual 'Not a Dependabot PR'
if ! jq -e --arg repo "$repo" '.user.type == "Bot" and .head.repo.full_name == $repo and (.head.ref|startswith("dependabot/npm_and_yarn/")) and .draft == false' <<< "$pr" >/dev/null; then
  manual 'Not a ready, same-repository npm Dependabot PR'
fi
count=$(jq -er '.changed_files' <<< "$pr")
[[ "$count" == 1 || "$count" == 2 ]] || manual 'Unexpected changed-file count'
files=$(gh api --paginate "repos/$repo/pulls/$number/files?per_page=100" | jq -cs 'add')
if ! jq -e --argjson count "$count" 'length == $count and any(.[]; .filename == "package-lock.json") and all(.[]; .status == "modified" and (.filename|IN("package.json","package-lock.json")))' <<< "$files" >/dev/null; then
  manual 'Changes outside the npm manifest and lockfile'
fi
comparison=$(gh api "repos/$repo/compare/$base...$head?per_page=1")
if ! jq -e '.behind_by == 0 and .ahead_by > 0' <<< "$comparison" >/dev/null; then
  manual 'Branch is not up to date with develop'
fi
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
for side in base head; do
  sha=$base
  [[ "$side" == base ]] || sha=$head
  for file in package.json package-lock.json; do
    gh api -H 'Accept: application/vnd.github.raw+json' "repos/$repo/contents/$file?ref=$sha" > "$tmp/$side-$file"
  done
done
finish "$(bash "$script_dir/classify-npm-patch.sh" "$tmp/base-package.json" "$tmp/head-package.json" "$tmp/base-package-lock.json" "$tmp/head-package-lock.json")"
