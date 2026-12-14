#!/usr/bin/env bash
set -euo pipefail
if (( $# != 5 )) || [[ ! "$1" =~ ^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$ ]]; then
  echo 'Usage: apply-dependabot-policy.sh <repo> <decision.json> <auto:true|false> <evaluate|approve> <approved-sha-or-empty>' >&2
  exit 2
fi
repo=$1 decision=$2 auto=$3 mode=$4 approval=$5
[[ "$auto" == true || "$auto" == false ]]
[[ "$mode" == evaluate || "$mode" == approve ]]
jq -e '(.number|type)=="number" and (.head|test("^[a-f0-9]{40}$")) and (.base|test("^[a-f0-9]{40}$")) and (.bot|type)=="boolean" and (.eligible|type)=="boolean"' "$decision" >/dev/null
number=$(jq -r '.number' "$decision")
[[ "$number" =~ ^[1-9][0-9]*$ ]]
head=$(jq -r '.head' "$decision")
base=$(jq -r '.base' "$decision")
bot=$(jq -r '.bot' "$decision")
eligible=$(jq -r '.eligible' "$decision")
# Refuse stale decisions, even if the PR number did not change.
pr=$(gh api "repos/$repo/pulls/$number")
jq -e --arg head "$head" --arg base "$base" --argjson bot "$bot" '.state == "open" and .base.ref == "develop" and .head.sha == $head and .base.sha == $base and ((.user.login == "dependabot[bot]") == $bot)' <<< "$pr" >/dev/null
post_status() {
  gh api --method POST "repos/$repo/statuses/$head" -f context='ci/dependabot-policy' -f state="$1" -f description="$2" >/dev/null
}
auto_active() {
  local state
  state=$(gh pr view "$number" --repo "$repo" --json autoMergeRequest,headRefOid) || return 1
  jq -e --arg head "$head" '.headRefOid == $head' <<< "$state" >/dev/null || return 1
  jq -r '.autoMergeRequest != null' <<< "$state"
}
disable_auto() {
  local active
  active=$(auto_active)
  if [[ "$active" == true ]]; then
    gh pr merge "$number" --repo "$repo" --disable-auto
  fi
}
if [[ "$mode" == approve ]]; then
  [[ "$bot" == true && "$approval" == "$head" ]] || { echo 'Approval must identify the current Dependabot head SHA' >&2; exit 1; }
  disable_auto
  post_status success 'Owner approved this exact head for manual merge'
  exit 0
fi
if [[ "$bot" != true ]]; then
  post_status success 'Manual PR: automatic merge is not requested'
  exit 0
fi
if [[ "$eligible" != true ]]; then
  post_status failure 'Not eligible for patch auto-merge; owner review required'
  disable_auto
  exit 0
fi
# Status publication and merge activation are independent rollout stages.
if [[ "$auto" != true ]]; then
  post_status success 'Eligible patch update; auto-merge disabled'
  exit 0
fi
# Native auto-merge is never armed without the strict required checks.
settings=$(gh api "repos/$repo")
rules=$(gh api "repos/$repo/rules/branches/develop")
jq -e '.allow_auto_merge == true and .allow_merge_commit == true' <<< "$settings" >/dev/null
jq -e 'any(.[]; .type == "pull_request") and any(.[]; .type == "required_status_checks" and .parameters.strict_required_status_checks_policy == true and ([.parameters.required_status_checks[].context] | contains(["Quality Gate Result","Analyze JavaScript/TypeScript","ci/dependabot-policy"])))' <<< "$rules" >/dev/null
jq -e '.draft == false and .user.type == "Bot"' <<< "$pr" >/dev/null
active=$(auto_active)
post_status success 'Eligible stable npm patch update'
if [[ "$active" != true ]]; then
  gh pr merge "$number" --repo "$repo" --auto --merge --match-head-commit "$head"
fi
