import { expect, test, type Page } from "@playwright/test";

type Candidate = { recipeId: string; name: string; job: string; craftLevel: number };
type Recipe = {
  recipeId: string;
  itemId: string;
  itemName: string;
  job: string;
  craftLevel: number;
  pieces: number;
  materials: Material[];
};
type Material = {
  itemId: string;
  itemName: string;
  quantity: number;
  isCraftable: boolean;
  isCrystal: boolean;
  recipes: Recipe[];
};

const planning = (page: Page) => page.getByRole("region", { name: "計画画面" });
const list = (page: Page) => planning(page).getByRole("region", { name: "製作リストのスクロール領域" });
const quantity = (page: Page) => planning(page).getByLabel("希望数量", { exact: true });
const addButton = (page: Page) => planning(page).getByRole("button", { name: "製作リストに追加" });
const procurement = (page: Page) => page.getByRole("table", { name: "必要素材一覧" });
const crafting = (page: Page) => page.getByRole("table", { name: "製作対象一覧" });
const materialCheck = (page: Page, name: string) => procurement(page).getByRole("checkbox", { name: `${name}を調達済みにする`, exact: true });
const craftCheck = (page: Page, recipe: Recipe) => crafting(page).getByRole("checkbox", { name: `${recipe.itemName}（${recipe.job}・Lv. ${recipe.craftLevel}）を製作済みにする`, exact: true });
const rowFor = (checkbox: ReturnType<Page["getByRole"]>) => checkbox.locator("xpath=ancestor::*[@role='row'][1]");
const number = (value: number) => value.toLocaleString("ja-JP");

async function screen(page: Page, name: "計画" | "調達" | "製作") {
  await page.getByRole("navigation", { name: "画面を選択" }).getByRole("button", { name, exact: true }).click();
  await expect(page.getByRole("region", { name: `${name}画面` })).toBeVisible();
}

// Exercise the actual browser search and detail requests, without intercepting them.
async function selectRecipe(page: Page, name: string, recipeId?: string): Promise<Recipe> {
  const input = planning(page).getByRole("textbox", { name: "アイテム名", exact: true });
  const search = page.waitForResponse(response => {
    const url = new URL(response.url());
    return url.pathname === "/api/crafts" && url.searchParams.get("name") === name &&
      response.request().method() === "GET";
  });
  await input.fill(name);
  const response = await search;
  expect(response.status()).toBe(200);
  const { items } = await response.json() as { items: Candidate[] };
  const index = items.findIndex(item => item.name === name && (!recipeId || item.recipeId === recipeId));
  expect(index, `Expected real catalog recipe: ${name} ${recipeId ?? ""}`).toBeGreaterThanOrEqual(0);
  const candidate = items[index];
  const option = page.getByRole("option").nth(index);
  await expect(option.getByText(candidate.name, { exact: true })).toBeVisible();
  await expect(option.getByText(`${candidate.job} · Lv. ${candidate.craftLevel}`, { exact: true })).toBeVisible();
  const detail = page.waitForResponse(result =>
    decodeURIComponent(new URL(result.url()).pathname) === `/api/recipes/${candidate.recipeId}` &&
    result.request().method() === "GET",
  );
  await option.click();
  const detailResponse = await detail;
  expect(detailResponse.status()).toBe(200);
  const recipe = await detailResponse.json() as Recipe;
  expect(recipe.recipeId).toBe(candidate.recipeId);
  expect(recipe.itemName).toBe(name);
  await expect(addButton(page)).toBeEnabled();
  return recipe;
}

async function register(page: Page, wanted: number) {
  await quantity(page).fill(String(wanted));
  await addButton(page).click();
  await expect(planning(page).getByRole("button", { name: "製作リストから削除" })).toBeVisible();
}

// Compare a real catalog's direct ingredients, avoiding a second implementation of the recursive BOM.
function directQuantities(recipe: Recipe, wanted: number) {
  const totals = new Map<string, { material: Material; quantity: number }>();
  for (const material of recipe.materials) {
    const previous = totals.get(material.itemId)?.quantity ?? 0;
    totals.set(material.itemId, { material, quantity: previous + Math.ceil(wanted / recipe.pieces) * material.quantity });
  }
  return totals;
}

async function expectMaterial(page: Page, material: Material, expected: number) {
  const row = rowFor(materialCheck(page, material.itemName));
  const category = material.isCrystal ? "クリスタル" : material.isCraftable ? "中間素材" : "末端素材";
  await expect(row.getByRole("cell").nth(2)).toHaveText(category);
  await expect(row.getByRole("cell").nth(3)).toHaveText(number(expected));
}

async function expectCraft(page: Page, recipe: Recipe, rounds: number) {
  const cells = rowFor(craftCheck(page, recipe)).getByRole("cell");
  await expect(cells.nth(5)).toHaveText(number(rounds));
  await expect(cells.nth(6)).toHaveText(number(rounds * recipe.pieces));
}

// T-003/T-008/T-015/T-065, procurement scenario 1, UC-C01..05:
// the actual API returns a parent and its child recipe; register both independently.
test("実レシピの完成品と中間素材を登録し、調達・製作へ集計する", async ({ page }) => {
  await page.goto("/");
  const root = await selectRecipe(page, "アイアンプレート");
  const intermediate = root.materials.find(material => material.isCraftable && material.recipes.length > 0);
  expect(intermediate, "Expected a craftable direct ingredient in アイアンプレート").toBeDefined();
  if (!intermediate) throw new Error("Missing intermediate material");
  const child = [...intermediate.recipes].sort((a, b) => a.recipeId < b.recipeId ? -1 : a.recipeId > b.recipeId ? 1 : 0)[0];

  const rootWanted = root.pieces + 1;
  await register(page, rootWanted);
  const actualChild = await selectRecipe(page, intermediate.itemName, child.recipeId);
  expect(actualChild.recipeId).toBe(child.recipeId);
  expect(actualChild.pieces).toBe(child.pieces);
  const childWanted = child.pieces;
  await register(page, childWanted);
  await expect(list(page).getByRole("button")).toHaveCount(2);

  const requiredChild = directQuantities(root, rootWanted).get(intermediate.itemId)?.quantity ?? 0;
  expect(requiredChild).toBeGreaterThan(0);
  const nestedRounds = Math.ceil(requiredChild / child.pieces);
  const leaf = child.materials.find(material => !material.isCraftable && !material.isCrystal);
  if (!leaf) throw new Error("Expected a direct noncraftable ingredient in intermediate recipe");
  // The chosen leaf must not also be supplied by a different branch. Validate
  // the catalog shape instead of silently weakening the expected quantity.
  expect(root.materials.filter(material => material.isCraftable)).toHaveLength(1);
  expect(child.materials.filter(material => material.isCraftable)).toHaveLength(0);
  const expectedLeaf = (directQuantities(root, rootWanted).get(leaf.itemId)?.quantity ?? 0)
    + (directQuantities(child, childWanted + nestedRounds * child.pieces).get(leaf.itemId)?.quantity ?? 0);

  await screen(page, "調達");
  await expectMaterial(page, intermediate, requiredChild);
  await expectMaterial(page, leaf, expectedLeaf);
  await screen(page, "製作");
  await expectCraft(page, root, Math.ceil(rootWanted / root.pieces));
  await expectCraft(page, child, nestedRounds + Math.ceil(childWanted / child.pieces));
  const rootStage = Number(await rowFor(craftCheck(page, root)).getByRole("cell").nth(1).innerText());
  const childStage = Number(await rowFor(craftCheck(page, child)).getByRole("cell").nth(1).innerText());
  expect(childStage).toBeLessThan(rootStage);
  await expect(rowFor(craftCheck(page, child)).getByText("完成品 / 中間素材", { exact: true })).toBeVisible();

  // Restore both products from browser storage and fetch their actual reference data again.
  const restored = [root, child].map(recipe => page.waitForResponse(response =>
    decodeURIComponent(new URL(response.url()).pathname) === `/api/recipes/${recipe.recipeId}` &&
    response.request().method() === "GET",
  ));
  await page.reload();
  for (const response of await Promise.all(restored)) expect(response.status()).toBe(200);
  await expect(list(page).getByRole("button")).toHaveCount(2);
  await expect(quantity(page)).toHaveValue(String(childWanted));
  await screen(page, "調達");
  await expectMaterial(page, leaf, expectedLeaf);
  await screen(page, "製作");
  await expectCraft(page, child, nestedRounds + Math.ceil(childWanted / child.pieces));
});

// T-017/T-018/T-019/T-021/T-023/T-046, procurement scenarios 5/6,
// UC-C09: real browser storage, reference re-fetch and independent progress.
test("製作計画と両進捗を復元し、計画変更・全削除を保存する", async ({ page, context, browser }) => {
  await page.goto("/");
  const recipe = await selectRecipe(page, "アイアンインゴット");
  const leaf = recipe.materials.find(material => !material.isCraftable && !material.isCrystal);
  if (!leaf) throw new Error("Expected a direct noncraftable ingredient");
  expect(recipe.materials.filter(material => material.isCraftable)).toHaveLength(0);
  const wanted = recipe.pieces + 1;
  await register(page, wanted);
  const leafQuantity = (value: number) => directQuantities(recipe, value).get(leaf.itemId)?.quantity ?? 0;
  await screen(page, "調達");
  await expectMaterial(page, leaf, leafQuantity(wanted));
  await materialCheck(page, leaf.itemName).check();
  await screen(page, "製作");
  await expect(craftCheck(page, recipe)).not.toBeChecked();
  await craftCheck(page, recipe).check();

  // Close and reopen the tab in the same browser context (same origin storage).
  await page.close();
  const reopened = await context.newPage();
  const restore = reopened.waitForResponse(response =>
    decodeURIComponent(new URL(response.url()).pathname) === `/api/recipes/${recipe.recipeId}` &&
    response.request().method() === "GET",
  );
  await reopened.goto("/");
  expect((await restore).status()).toBe(200);
  await expect(quantity(reopened)).toHaveValue(String(wanted));
  await expect(list(reopened).getByRole("button")).toHaveCount(1);
  await screen(reopened, "調達");
  await expect(materialCheck(reopened, leaf.itemName)).toBeChecked();
  await expectMaterial(reopened, leaf, leafQuantity(wanted));
  await screen(reopened, "製作");
  await expect(craftCheck(reopened, recipe)).toBeChecked();
  await expectCraft(reopened, recipe, Math.ceil(wanted / recipe.pieces));

  // A fresh context has no browser-local plan.
  const isolated = await browser.newContext({ baseURL: new URL(reopened.url()).origin });
  try {
    const other = await isolated.newPage();
    await other.goto("/");
    await expect(list(other).getByText("製作品が登録されていません")).toBeVisible();
  } finally {
    await isolated.close();
  }

  await screen(reopened, "計画");
  const updated = wanted + recipe.pieces;
  await quantity(reopened).fill(String(updated));
  await quantity(reopened).blur();
  await reopened.reload();
  await expect(quantity(reopened)).toHaveValue(String(updated));
  await screen(reopened, "調達");
  await expect(materialCheck(reopened, leaf.itemName)).not.toBeChecked();
  await expectMaterial(reopened, leaf, leafQuantity(updated));
  await screen(reopened, "製作");
  await expect(craftCheck(reopened, recipe)).not.toBeChecked();
  await expectCraft(reopened, recipe, Math.ceil(updated / recipe.pieces));

  await screen(reopened, "計画");
  await planning(reopened).getByRole("button", { name: "すべて削除" }).click();
  await reopened.reload();
  await expect(list(reopened).getByText("製作品が登録されていません")).toBeVisible();
  await screen(reopened, "調達");
  await expect(procurement(reopened).getByText("製作品が登録されていません")).toBeVisible();
  await screen(reopened, "製作");
  await expect(crafting(reopened).getByText("製作品が登録されていません")).toBeVisible();
  await screen(reopened, "計画");
  await selectRecipe(reopened, recipe.itemName, recipe.recipeId);
  await expect(quantity(reopened)).toHaveValue("1");
});
