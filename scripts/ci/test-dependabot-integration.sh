#!/usr/bin/env bash
set -euo pipefail
script_dir=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
export FIXTURE="$tmp"
mkdir "$tmp/bin"
export PATH="$tmp/bin:$PATH"
export HEAD_SHA=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
export BASE_SHA=bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
cat > "$tmp/bin/gh" <<'MOCK'
#!/usr/bin/env bash
set -euo pipefail
case "$1 $2" in
  'api --paginate') cat "$FIXTURE/files.json" ;;
  'api -H')
    path=$4
    if [[ "$path" == *"ref=$HEAD_SHA" ]]; then side=head; else side=base; fi
    file=${path#*/contents/}; file=${file%%\?*}
    cat "$FIXTURE/$side-$file" ;;
  'api --method') printf '%s\n' "$*" >> "$FIXTURE/writes"; echo '{}' ;;
  'api repos/owner/repo/pulls/1') cat "$FIXTURE/pr.json" ;;
  'api repos/owner/repo') cat "$FIXTURE/settings.json" ;;
  'api repos/owner/repo/rules/branches/develop') cat "$FIXTURE/rules.json" ;;
  api\ repos/owner/repo/compare/*) echo '{"behind_by":0,"ahead_by":1}' ;;
  'pr view') cat "$FIXTURE/view.json" ;;
  'pr merge') printf '%s\n' "$*" >> "$FIXTURE/writes" ;;
  *) echo "Unexpected mock gh command: $*" >&2; exit 1 ;;
esac
MOCK
chmod +x "$tmp/bin/gh"
cd "$tmp"
jq -n --arg head "$HEAD_SHA" --arg base "$BASE_SHA" '{state:"open",base:{ref:"develop",sha:$base},head:{sha:$head,ref:"dependabot/npm_and_yarn/patch",repo:{full_name:"owner/repo"}},user:{login:"dependabot[bot]",type:"Bot"},draft:false,changed_files:2}' > pr.json
cp pr.json original-pr.json
printf '%s\n' '[{"filename":"package.json","status":"modified"},{"filename":"package-lock.json","status":"modified"}]' > files.json
for side in base head; do
  if [[ "$side" == base ]]; then version=1.2.3; else version=1.2.4; fi
  jq -n --arg v "$version" '{name:"app",dependencies:{a:("^"+$v)}}' > "$side-package.json"
  jq -n --slurpfile m "$side-package.json" --arg v "$version" '{lockfileVersion:3,packages:{"":$m[0],"node_modules/a":{version:$v,resolved:("https://registry.npmjs.org/a/-/a-"+$v+".tgz"),integrity:("sha512-"+$v)}}}' > "$side-package-lock.json"
done
printf '%s\n' '{"allow_auto_merge":true,"allow_merge_commit":true}' > settings.json
printf '%s\n' '[{"type":"pull_request"},{"type":"required_status_checks","parameters":{"strict_required_status_checks_policy":true,"required_status_checks":[{"context":"Quality Gate Result"},{"context":"Analyze JavaScript/TypeScript"},{"context":"ci/dependabot-policy"}]}}]' > rules.json
cp rules.json original-rules.json
jq -n --arg head "$HEAD_SHA" '{headRefOid:$head,autoMergeRequest:null}' > view.json
: > writes
bash "$script_dir/inspect-dependabot-pr.sh" owner/repo 1 > decision.json
jq -e '.eligible and .bot' decision.json >/dev/null
test ! -s writes
apply() { bash "$script_dir/apply-dependabot-policy.sh" owner/repo "$@"; }
apply decision.json false evaluate ''
grep -q 'state=success' writes
if grep -q 'pr merge' writes; then exit 1; fi
: > writes
apply decision.json true evaluate ''
grep -q -- "--auto --merge --match-head-commit $HEAD_SHA" writes
: > writes
printf '[]\n' > rules.json
if apply decision.json true evaluate ''; then exit 1; fi
test ! -s writes
cp original-rules.json rules.json
jq '.head.sha="cccccccccccccccccccccccccccccccccccccccc"' original-pr.json > pr.json
if apply decision.json true evaluate ''; then exit 1; fi
test ! -s writes
cp original-pr.json pr.json
jq '.head.ref="dependabot/docker/node"' original-pr.json > pr.json
bash "$script_dir/inspect-dependabot-pr.sh" owner/repo 1 > ineligible.json
jq -e '.bot and (.eligible|not)' ineligible.json >/dev/null
test ! -s writes
jq -n --arg head "$HEAD_SHA" '{headRefOid:$head,autoMergeRequest:{enabledAt:"test"}}' > view.json
apply ineligible.json true evaluate ''
grep -q 'state=failure' writes
grep -q -- '--disable-auto' writes
: > writes
if apply ineligible.json true approve "$BASE_SHA"; then exit 1; fi
test ! -s writes
apply ineligible.json true approve "$HEAD_SHA"
grep -q 'state=success' writes
grep -q -- '--disable-auto' writes
: > writes
jq '.user={login:"owner",type:"User"}' original-pr.json > pr.json
bash "$script_dir/inspect-dependabot-pr.sh" owner/repo 1 > human.json
jq -e '(.bot|not) and (.eligible|not)' human.json >/dev/null
apply human.json true evaluate ''
grep -q 'state=success' writes
if grep -q 'pr merge' writes; then exit 1; fi
echo 'Dependabot API/merge command mock tests passed (no real GitHub writes).'
