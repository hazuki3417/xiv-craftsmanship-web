# Input: fetch-metadata updated-dependencies-json; $files[0]: PR file list.
def parse($pattern):
  if type == "string" then ([capture($pattern)] | .[0]) else null end;
def version:
  parse("^v?(?<major>[1-9][0-9]*)\\.(?<minor>0|[1-9][0-9]*)\\.(?<patch>0|[1-9][0-9]*)$");
def greater($old):
  (length > ($old | length)) or (length == ($old | length) and . > $old);
def compatible($allow_v):
  . as $dep |
  if ($allow_v | not) and ([$dep.prevVersion, $dep.newVersion] | any(.[]; type != "string" or startswith("v"))) then false
  else
    ($dep.prevVersion | version) as $old | ($dep.newVersion | version) as $new |
    $old != null and $new != null and $old.major == $new.major and
    (if $old.minor == $new.minor then
       $dep.updateType == "version-update:semver-patch" and ($new.patch | greater($old.patch))
     else
       $dep.updateType == "version-update:semver-minor" and ($new.minor | greater($old.minor))
     end)
  end;
def known_dependency:
  type == "object" and (.dependencyName | type == "string" and length > 0) and
  (.dependencyType == "direct:production" or .dependencyType == "direct:development") and
  .maintainerChanges == false;
def changed_lines($prefix):
  [.patch | split("\n")[] | select(startswith($prefix)) | .[1:]];
def complete_patch:
  .status == "modified" and (.patch | type == "string") and
  (.additions | type == "number" and . > 0) and .additions == .deletions and
  ((changed_lines("+") | length) == .additions) and
  ((changed_lines("-") | length) == .deletions);
def docker_ref:
  parse("^FROM node:(?<tag>[0-9][0-9a-z.-]*)@sha256:(?<digest>[0-9a-f]{64}) AS (?<stage>builder|runner)$");
def docker_tag:
  parse("^(?<major>[1-9][0-9]*)(?:\\.(?<minor>0|[1-9][0-9]*))?(?:\\.(?<patch>0|[1-9][0-9]*))?(?<variant>-alpine(?:[0-9.]+)?)$");
def compatible_tag($old; $new):
  ($old | docker_tag) as $a | ($new | docker_tag) as $b |
  $a != null and $b != null and $a.major == $b.major and $a.variant == $b.variant and
  ($old == $new or
    ($a.minor != null and $b.minor != null and (($a.patch == null) == ($b.patch == null)) and
      (($b.minor | greater($a.minor)) or
        ($a.minor == $b.minor and $a.patch != null and ($b.patch | greater($a.patch))))));
def docker_file:
  if complete_patch and .filename == "docker/xiv-craftsmanship-web/Dockerfile" and .additions == 2 then
    (changed_lines("-") | map(docker_ref) | sort_by(.stage)) as $old |
    (changed_lines("+") | map(docker_ref) | sort_by(.stage)) as $new |
    ([$old, $new] | all(.[];
      length == 2 and all(.[]; . != null) and map(.stage) == ["builder", "runner"] and
      .[0].tag == .[1].tag and .[0].digest == .[1].digest)) and
    $old[0].digest != $new[0].digest and compatible_tag($old[0].tag; $new[0].tag)
  else false end;
def action_ref:
  parse("^(?<prefix>[ \\t]*(?:- )?uses:[ \\t]*)(?<name>[A-Za-z0-9_.-]+/[A-Za-z0-9_./-]+)@(?<sha>[0-9a-f]{40})[ \\t]*(?:#.*)?$");
def action_file($names):
  if complete_patch and
    (.filename | test("^\\.github/(workflows/[^/]+\\.ya?ml|actions/.+/action\\.ya?ml)$")) and
    .filename != ".github/workflows/dependabot-policy.yml" then
    (changed_lines("-") | map(action_ref)) as $old |
    (changed_lines("+") | map(action_ref)) as $new |
    all(range(0; $old | length); . as $i |
      $old[$i] != null and $new[$i] != null and
      $old[$i].prefix == $new[$i].prefix and $old[$i].name == $new[$i].name and
      $old[$i].sha != $new[$i].sha and ($names | index($old[$i].name) != null))
  else false end;
. as $deps | $files[0] as $changed |
if ($deps | type != "array" or length == 0) or ($changed | type != "array" or length == 0) then false
elif ($deps | all(.[]; known_dependency and .packageEcosystem == "npm_and_yarn" and .directory == "/" and compatible(false))) then
  $changed | all(.[]; .status == "modified" and (.filename == "package.json" or .filename == "package-lock.json"))
elif ($deps | length == 1 and all(.[]; known_dependency and .packageEcosystem == "docker" and .directory == "/docker/xiv-craftsmanship-web" and .dependencyName == "node")) then
  $changed | length == 1 and all(.[]; docker_file)
elif ($deps | all(.[]; known_dependency and .packageEcosystem == "github_actions" and .directory == "/" and .dependencyName != "dependabot/fetch-metadata" and compatible(true))) then
  ($deps | map(.dependencyName) | unique) as $names |
  ($changed | all(.[]; action_file($names))) and
  (($changed | map(changed_lines("+") | map(action_ref) | map(.name)) | add | unique) == $names)
else false end
