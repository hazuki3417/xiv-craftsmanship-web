#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/../.."
# Use the same Compose files for startup, inspection and teardown.
compose=(docker compose -p craftsmanship-integration -f compose.tasks.yaml --profile integration)
if [[ "${MEASURE_LOCAL_WEB:-}" == 1 ]]; then
  compose+=(-f compose.override.web-local.yaml)
fi
port="${INTEGRATION_WEB_PORT:-3002}"
base="http://127.0.0.1:$port"

# A smoke run starts with fresh seed data; leave teardown to the caller.
"${compose[@]}" down -v --remove-orphans
"${compose[@]}" up -d --wait --wait-timeout 900
"${compose[@]}" ps

# Use the actual Web BFF and API backed by the initialized DB.
node --input-type=module - "$base" <<'JS'
import assert from 'node:assert/strict';

const base = process.argv[2];
async function request(path, expected = 200) {
  const res = await fetch(base + path, { signal: AbortSignal.timeout(20000) });
  assert.equal(res.status, expected, path);
  return res;
}
await request('/');
const search = await (await request('/api/craft?' + new URLSearchParams({ name: 'インゴット' }))).json();
assert.ok(Array.isArray(search.items) && search.items.length > 0, 'expected real seed search results');
assert.equal(typeof search.hasMore, 'boolean');
const item = search.items[0];
assert.ok(typeof item.recipeId === 'string' && item.recipeId.length > 0);
assert.ok(item.name.includes('インゴット'));
const recipe = await (await request('/api/recipe/' + encodeURIComponent(item.recipeId))).json();
assert.equal(recipe.recipeId, item.recipeId);
assert.equal(recipe.itemName, item.name);
assert.ok(Array.isArray(recipe.materials) && recipe.materials.length > 0);
await request('/api/craft?name=', 400);
await request('/api/recipe/nonexistent', 404);
console.log('3-layer smoke passed:', item.name, item.recipeId);
JS

# Inspect the images of the actual running containers (not a fresh tag lookup).
for service in db api web; do
  cid=$("${compose[@]}" ps -q "$service")
  image_id=$(docker inspect --format '{{.Image}}' "$cid")
  if [[ "$service" == web && "${MEASURE_LOCAL_WEB:-}" == 1 ]]; then
    test "$image_id" = "${MEASURE_WEB_IMAGE_ID:?Expected Web image ID is required}"
  fi
  printf '%s: ' "$service"
  docker image inspect --format '{{.Id}} {{json .RepoDigests}}' "$image_id"
done
