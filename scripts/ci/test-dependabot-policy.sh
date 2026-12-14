#!/usr/bin/env bash
set -euo pipefail
script_dir=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cd "$tmp"
fixture() {
  local version=$1 name=$2
  jq -n --arg v "$version" '{name:"app",dependencies:{a:("^"+$v)}}' > "$name.json"
  jq -n --slurpfile m "$name.json" --arg v "$version" '{lockfileVersion:3,packages:{"":$m[0],"node_modules/a":{version:$v,resolved:("https://registry.npmjs.org/a/-/a-"+$v+".tgz"),integrity:("sha512-"+$v)}}}' > "$name-lock.json"
}
check() {
  local label=$1 expected=$2 old=$3 new=$4 result
  result=$(bash "$script_dir/classify-npm-patch.sh" "$old.json" "$new.json" "$old-lock.json" "$new-lock.json")
  jq -e --argjson expected "$expected" '.eligible == $expected' <<< "$result" >/dev/null || { echo "FAIL: $label: $result" >&2; exit 1; }
  echo "PASS: $label"
}
fixture 1.2.3 old
fixture 1.2.4 patch
fixture 1.3.0 minor
fixture 2.0.0 major
fixture 0.2.3 zero-old
fixture 0.2.4 zero-new
fixture 1.2.5-beta prerelease
check patch true old patch
check minor false old minor
check major false old major
check zero-major false zero-old zero-new
check prerelease false old prerelease
check downgrade false patch old
check unchanged false old old
cp patch.json lock-only.json
cp patch-lock.json lock-only-lock.json
cp old.json lock-only.json
jq --slurpfile m old.json '.packages[""]=$m[0]' lock-only-lock.json > tmp.json; mv tmp.json lock-only-lock.json
check lock-only true old lock-only
cp patch.json mixed.json
jq '.packages["node_modules/b"]={version:"1.1.0",resolved:"https://registry.npmjs.org/b/-/b.tgz",integrity:"sha512-b"}' patch-lock.json > mixed-lock.json
check added-package false old mixed
cp patch.json metadata.json
jq '.packages["node_modules/a"].hasInstallScript=true' patch-lock.json > metadata-lock.json
check install-script false old metadata
cp patch.json registry.json
jq '.packages["node_modules/a"].resolved="https://other.example/a.tgz"' patch-lock.json > registry-lock.json
check other-registry false old registry
jq '.scripts={postinstall:"unexpected"}' patch.json > scripts.json
cp patch-lock.json scripts-lock.json
check manifest-script false old scripts
jq '.packages[""].dependencies.a="^1.2.5"' patch-lock.json > mismatch-lock.json
cp patch.json mismatch.json
check lock-mismatch false old mismatch
# Mixed group: one patch and one major, both entries present on both sides.
cp old.json group-old.json; cp patch.json group-new.json
jq '.packages["node_modules/b"]={version:"1.0.0",resolved:"https://registry.npmjs.org/b/-/b.tgz",integrity:"sha512-old"}' old-lock.json > group-old-lock.json
jq '.packages["node_modules/b"]={version:"2.0.0",resolved:"https://registry.npmjs.org/b/-/b.tgz",integrity:"sha512-new"}' patch-lock.json > group-new-lock.json
check mixed-major false group-old group-new
jq '.packages["node_modules/b"].version="1.0.1"' group-new-lock.json > tmp.json; mv tmp.json group-new-lock.json
check grouped-patches true group-old group-new
printf '{invalid' > broken.json
if bash "$script_dir/classify-npm-patch.sh" old.json broken.json old-lock.json patch-lock.json; then exit 1; fi
echo 'Dependabot policy regression tests passed.'
