#!/usr/bin/env bash
set -euo pipefail

policy="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)/dependabot-policy.jq"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
count=0

check() {
  local name=$1 expected=$2 deps=$3 files=$4 actual
  printf '%s\n' "$files" > "$tmp/files.json"
  actual=$(jq -c --slurpfile files "$tmp/files.json" -f "$policy" <<< "$deps")
  if [[ "$actual" != "$expected" ]]; then
    printf 'FAIL: %s (expected %s, got %s)\n' "$name" "$expected" "$actual" >&2
    exit 1
  fi
  count=$((count + 1))
  printf 'PASS: %s\n' "$name"
}

npm='[{"dependencyName":"vite","dependencyType":"direct:development","packageEcosystem":"npm_and_yarn","directory":"/","maintainerChanges":false,"updateType":"version-update:semver-patch","prevVersion":"8.4.1","newVersion":"8.4.2"}]'
npm_files='[{"filename":"package-lock.json","status":"modified"}]'
minor=$(jq -c '.[0] |= (.newVersion="8.5.0" | .updateType="version-update:semver-minor")' <<< "$npm")
check 'npm patch' true "$npm" "$npm_files"
check 'npm minor' true "$minor" "$npm_files"
check 'npm major' false "$(jq -c '.[0] |= (.newVersion="9.0.0" | .updateType="version-update:semver-major")' <<< "$npm")" "$npm_files"
check 'npm 0.x' false "$(jq -c '.[0] |= (.prevVersion="0.4.1" | .newVersion="0.4.2")' <<< "$npm")" "$npm_files"
check 'npm unknown' false "$(jq -c '.[0].updateType=null' <<< "$npm")" "$npm_files"
check 'npm prerelease' false "$(jq -c '.[0].newVersion="8.4.2-beta"' <<< "$npm")" "$npm_files"
check 'npm downgrade' false "$(jq -c '.[0].newVersion="8.4.0"' <<< "$npm")" "$npm_files"
check 'npm indirect' false "$(jq -c '.[0].dependencyType="indirect"' <<< "$npm")" "$npm_files"
check 'npm maintainer change' false "$(jq -c '.[0].maintainerChanges=true' <<< "$npm")" "$npm_files"
check 'npm extra file' false "$npm" "$(jq -c '. + [{filename:"src/index.ts",status:"modified"}]' <<< "$npm_files")"
check 'npm mixed compatible updates' true "$(jq -cn --argjson a "$npm" --argjson b "$minor" '$a+$b')" "$npm_files"
check 'empty metadata' false '[]' "$npm_files"
check 'empty files' false "$npm" '[]'

docker='[{"dependencyName":"node","dependencyType":"direct:production","packageEcosystem":"docker","directory":"/docker/xiv-craftsmanship-web","maintainerChanges":false,"updateType":"version-update:semver-major","prevVersion":"`454d0b0`","newVersion":"26-alpine"}]'
printf -v old_digest '%064d' 1
printf -v new_digest '%064d' 2
docker_files() {
  local old=$1 new=$2 runner_digest=${3:-$new_digest} patch
  printf -v patch '@@ -1,2 +1,2 @@\n-FROM node:%s@sha256:%s AS builder\n-FROM node:%s@sha256:%s AS runner\n+FROM node:%s@sha256:%s AS builder\n+FROM node:%s@sha256:%s AS runner' \
    "$old" "$old_digest" "$old" "$old_digest" "$new" "$new_digest" "$new" "$runner_digest"
  jq -cn --arg patch "$patch" '[{filename:"docker/xiv-craftsmanship-web/Dockerfile",status:"modified",additions:2,deletions:2,patch:$patch}]'
}
check 'Docker digest despite metadata major' true "$docker" "$(docker_files 26-alpine 26-alpine)"
check 'Docker patch' true "$docker" "$(docker_files 26.1.1-alpine 26.1.2-alpine)"
check 'Docker minor' true "$docker" "$(docker_files 26.1.9-alpine 26.2.0-alpine)"
check 'Docker major' false "$docker" "$(docker_files 26-alpine 27-alpine)"
check 'Docker distribution change' false "$docker" "$(docker_files 26-alpine 26-slim)"
check 'Docker inconsistent stages' false "$docker" "$(docker_files 26-alpine 26-alpine "$old_digest")"
check 'Docker incomplete patch' false "$docker" "$(docker_files 26-alpine 26-alpine | jq -c '.[0].additions=3')"
check 'Docker tag precision change' false "$docker" "$(docker_files 26-alpine 26.1-alpine)"
check 'Docker downgrade' false "$docker" "$(docker_files 26.2-alpine 26.1-alpine)"

actions='[{"dependencyName":"github/codeql-action/init","dependencyType":"direct:production","packageEcosystem":"github_actions","directory":"/","maintainerChanges":false,"updateType":"version-update:semver-patch","prevVersion":"4.39.5","newVersion":"4.39.6"}]'
printf -v old_sha '%040d' 1
printf -v new_sha '%040d' 2
action_files() {
  local name=${1:-github/codeql-action/init} path=${2:-.github/workflows/codeql.yml}
  local target=${3:-$name} ref=${4:-$new_sha} patch
  printf -v patch '@@ -1 +1 @@\n-        uses: %s@%s # v4.39.5\n+        uses: %s@%s # v4.39.6' "$name" "$old_sha" "$target" "$ref"
  jq -cn --arg path "$path" --arg patch "$patch" '[{filename:$path,status:"modified",additions:1,deletions:1,patch:$patch}]'
}
check 'Actions patch' true "$actions" "$(action_files)"
check 'Actions minor with v prefix' true "$(jq -c '.[0] |= (.prevVersion="v4.39.5" | .newVersion="v4.40.0" | .updateType="version-update:semver-minor")' <<< "$actions")" "$(action_files)"
check 'Actions major' false "$(jq -c '.[0] |= (.newVersion="5.0.0" | .updateType="version-update:semver-major")' <<< "$actions")" "$(action_files)"
check 'Actions non-SHA reference' false "$actions" "$(action_files github/codeql-action/init .github/workflows/codeql.yml github/codeql-action/init v4.39.6)"
check 'Actions changed source' false "$actions" "$(action_files github/codeql-action/init .github/workflows/codeql.yml other/action)"
check 'Actions policy workflow' false "$actions" "$(action_files github/codeql-action/init .github/workflows/dependabot-policy.yml)"
check 'Actions policy dependency' false "$(jq -c '.[0].dependencyName="dependabot/fetch-metadata"' <<< "$actions")" "$(action_files dependabot/fetch-metadata)"
check 'Actions additional metadata without diff' false "$(jq -c '. + [.[0] | .dependencyName="other/action"]' <<< "$actions")" "$(action_files)"
check 'Actions composite' true "$actions" "$(action_files github/codeql-action/init .github/actions/setup-project/action.yml)"
check 'Actions missing patch' false "$actions" "$(action_files | jq -c '.[0].patch=null')"
check 'mixed ecosystems' false "$(jq -cn --argjson a "$npm" --argjson b "$actions" '$a+$b')" "$npm_files"

printf '%s policy cases passed\n' "$count"
