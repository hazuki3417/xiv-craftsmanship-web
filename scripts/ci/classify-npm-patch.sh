#!/usr/bin/env bash
set -euo pipefail
if (( $# != 4 )); then
  echo 'Usage: classify-npm-patch.sh <base-package.json> <head-package.json> <base-lock.json> <head-lock.json>' >&2
  exit 2
fi
# Conservative policy: stable, strictly increasing patch versions only. Any
# other manifest/lock metadata change is sent to human review, not ignored.
jq -ce -n --slurpfile bm "$1" --slurpfile hm "$2" --slurpfile bl "$3" --slurpfile hl "$4" '
  def one: if length == 1 and (.[0] | type) == "object" then .[0] else error("Expected one JSON object") end;
  def semver: if type == "string" then
    try capture("^(?<prefix>[~^]?)(?<major>0|[1-9][0-9]*)\\.(?<minor>0|[1-9][0-9]*)\\.(?<patch>0|[1-9][0-9]*)$") catch null
    else null end // null;
  def patch($old;$new): ($old|semver) as $a | ($new|semver) as $b |
    $a != null and $b != null and $a.prefix == $b.prefix and
    ($a.major|tonumber) > 0 and $a.major == $b.major and $a.minor == $b.minor and
    ($b.patch|tonumber) > ($a.patch|tonumber);
  def deps: . // {} | if type == "object" then . else error("Invalid dependency map") end;
  def map_issues($old;$new;$label): ($old|deps) as $a | ($new|deps) as $b |
    if ($a|keys) != ($b|keys) then ["Dependency set changed: "+$label]
    else [$a|keys[] as $k | select($a[$k] != $b[$k] and (patch($a[$k];$b[$k])|not)) | "Non-patch declaration: "+$label+"/"+$k] end;
  def manifest_issues($a;$b):
    (if ($a|del(.dependencies,.devDependencies)) != ($b|del(.dependencies,.devDependencies)) then ["Other manifest metadata changed"] else [] end)
    + map_issues($a.dependencies;$b.dependencies;"dependencies")
    + map_issues($a.devDependencies;$b.devDependencies;"devDependencies");
  def root_matches($m;$l): (($m.dependencies|deps) == ($l.dependencies|deps)) and (($m.devDependencies|deps) == ($l.devDependencies|deps));
  def lock_entry_ok($a;$b):
    patch($a.version;$b.version) and (($a.version|semver).prefix == "") and
    (($b.resolved|type) == "string") and ($b.resolved|startswith("https://registry.npmjs.org/")) and
    (($b.integrity|type) == "string") and ($b.integrity|length > 0) and
    (($a|del(.version,.resolved,.integrity)) == ($b|del(.version,.resolved,.integrity)));
  ($bm|one) as $m0 | ($hm|one) as $m1 | ($bl|one) as $l0 | ($hl|one) as $l1
  | if (($l0.packages|type) != "object") or (($l1.packages|type) != "object") or
       (($l0.packages[""]|type) != "object") or (($l1.packages[""]|type) != "object")
    then error("Invalid lockfile packages") else . end
  | $l0.packages as $p0 | $l1.packages as $p1
  | (manifest_issues($m0;$m1)
     + (if $l0.lockfileVersion != 3 or $l1.lockfileVersion != 3 or ($l0|del(.packages)) != ($l1|del(.packages)) then ["Unsupported or changed lockfile metadata"] else [] end)
     + (if root_matches($m0;$p0[""]) and root_matches($m1;$p1[""]) then [] else ["Manifest and lockfile root mismatch"] end)
     + manifest_issues($p0[""];$p1[""])
     + (if ($p0|keys) != ($p1|keys) then ["Lockfile package set changed"] else [] end)
     + [$p0|keys[] as $k | select($k != "" and ($p1|has($k)) and $p0[$k] != $p1[$k] and (lock_entry_ok($p0[$k];$p1[$k])|not)) | "Non-patch or metadata change: "+$k]
     + (if $m0 == $m1 and $l0 == $l1 then ["No dependency change"] else [] end)
     + (if any($p0|keys[]; . as $k | $k != "" and ($p1|has($k)) and $p0[$k].version != $p1[$k].version) then [] else ["No resolved version change"] end)
    ) as $reasons
  | {eligible:($reasons|length == 0), reasons:$reasons}'
