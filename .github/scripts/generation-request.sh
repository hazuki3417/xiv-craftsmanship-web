#!/usr/bin/env bash
set -euo pipefail

case "${2:-}" in
  openapi)
    command_name='/openapi generate'
    comment_pattern='^/openapi[[:space:]]generate[[:space:]]([A-Za-z0-9._/-]+)[[:space:]]*$'
    prefix=chore/openapi-codegen-
    output_dir=src/openapi
    commit_prefix='chore(openapi): generate client'
    pr_prefix='chore(openapi): review generated client'
    description='OpenAPI client'
    request_name='OpenAPI generation request'
    review_text='Generated client requires separate PR review and manual merge.'
    ;;
  vrt)
    command_name='/vrt baseline'
    comment_pattern='^/vrt[[:space:]]baseline[[:space:]]([A-Za-z0-9._/-]+)[[:space:]]*$'
    prefix=chore/vrt-baseline-
    output_dir=tests/vrt/baselines
    commit_prefix='test(vrt): generate baseline candidates'
    pr_prefix='test(vrt): review baseline candidates'
    description='Unapproved VRT baseline candidates'
    request_name='VRT baseline request'
    review_text='Candidate images require separate PR review and manual merge.'
    ;;
  *) echo 'Expected request kind: openapi or vrt' >&2; exit 2 ;;
esac

resolve() {
  if [[ "$EVENT_NAME" == issue_comment ]]; then
    if [[ ! "$COMMENT_BODY" =~ $comment_pattern ]]; then
      echo "Expected: $command_name <target-branch>" >&2
      exit 1
    fi
    target="${BASH_REMATCH[1]}"
  else
    target="$TARGET_INPUT"
  fi
  if [[ -z "$target" || "$target" == HEAD || "$target" == -* || "$target" == refs/* || "$target" == "$prefix"* ]]; then
    echo 'Unsupported target branch' >&2
    exit 1
  fi
  git check-ref-format "refs/heads/$target"
  git check-ref-format --branch "$target"
  hash="$(printf %s "$target" | sha256sum | cut -c1-14)"
  printf 'target=%s\ncandidate=%s%s\n' "$target" "$prefix" "$hash" >> "$GITHUB_OUTPUT"
}

# The write-enabled job runs this script from the workflow's own commit.
# Generated files are downloaded outside the target checkout before copying.
verify_output_path() {
  local part current='' links
  local -a parts
  IFS=/ read -r -a parts <<< "$output_dir"
  for part in "${parts[@]}"; do
    current="${current:+$current/}$part"
    if [[ -L "$current" || ( -e "$current" && ! -d "$current" ) ]]; then
      echo "Unexpected output path: $current" >&2
      exit 1
    fi
  done
  if [[ -d "$output_dir" ]]; then
    links="$(find "$output_dir" -type l -print -quit)"
    if [[ -n "$links" ]]; then
      echo "Symbolic link in output path: $links" >&2
      exit 1
    fi
  fi
}

publish() {
  local auth target_sha remote_sha pr links
  auth="AUTHORIZATION: basic $(printf 'x-access-token:%s' "$GH_TOKEN" | base64 -w0)"
  target_sha="$(git -c http.extraheader="$auth" ls-remote --heads origin "refs/heads/$TARGET" | cut -f1)"
  if [[ "$(git rev-parse HEAD)" != "$SOURCE_SHA" || "$target_sha" != "$SOURCE_SHA" ]]; then
    echo 'Target branch changed since generation. Please retry.' >&2
    exit 1
  fi
  verify_output_path
  links="$(find "$GENERATED_DIR" -type l -print -quit)"
  if [[ -n "$links" ]]; then
    echo "Symbolic link in generated files: $links" >&2
    exit 1
  fi
  if [[ "$2" == openapi ]]; then
    rm -rf -- "$output_dir"
  fi
  mkdir -p -- "$output_dir"
  cp -a -- "$GENERATED_DIR/." "$output_dir/"

  git config user.name 'github-actions[bot]'
  git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
  if [[ "$2" == openapi ]]; then
    git add -f -A -- "$output_dir/"
  else
    git add -A -- "$output_dir/"
  fi
  if git diff --cached --quiet; then
    echo 'No generated changes against the target branch.'
    echo 'status=unchanged' >> "$GITHUB_OUTPUT"
    return
  fi
  git switch -c "$CANDIDATE"
  git commit -m "$commit_prefix for $TARGET"
  # An empty result means the branch does not exist; connection errors fail.
  remote_sha="$(git -c http.extraheader="$auth" ls-remote --heads origin "refs/heads/$CANDIDATE" | cut -f1)"
  if [[ -n "$remote_sha" ]]; then
    git -c http.extraheader="$auth" push --force-with-lease="refs/heads/$CANDIDATE:$remote_sha" origin "HEAD:refs/heads/$CANDIDATE"
  else
    git -c http.extraheader="$auth" push origin "HEAD:refs/heads/$CANDIDATE"
  fi
  pr="$(gh pr list --repo "$GH_REPO" --state open --head "$CANDIDATE" --base "$TARGET" --json number --jq '.[0].number // empty')"
  if [[ -z "$pr" ]]; then
    gh pr create --repo "$GH_REPO" --head "$CANDIDATE" --base "$TARGET" \
      --title "$pr_prefix for $TARGET" \
      --body "$description generated from $TARGET. Review before manually merging. Re-running updates this PR. No automatic approval or merge. Source run: $RUN_URL"
  else
    echo "Updated existing candidate PR #$pr"
  fi
  echo 'status=published' >> "$GITHUB_OUTPUT"
}

case "${1:-}" in
  resolve) resolve ;;
  publish) publish "$@" ;;
  notify)
    gh issue comment "$ISSUE" --repo "$GH_REPO" --body "$request_name for $TARGET: $STATUS. See $RUN_URL. $review_text"
    ;;
  *) echo 'Usage: generation-request.sh {resolve|publish|notify} {openapi|vrt}' >&2; exit 2 ;;
esac
