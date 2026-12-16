import { expect, type Page } from "playwright/test";
import { config } from "../config.ts";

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

async function screen(page: Page, name: "計画" | "調達" | "製作") {
  await page.getByRole("navigation", { name: "画面を選択" }).getByRole("button", { name, exact: true }).click();
  await expect(page.getByRole("region", { name: `${name}画面` })).toBeVisible();
}

// Exercise the actual browser search and detail requests, without intercepting them.
async function selectRecipe(page: Page, name: string, recipeId?: string): Promise<Recipe> {
  const input = planning(page).getByRole("textbox", { name: "アイテム名", exact: true });
  const search = page.waitForResponse(response => {
    const url = new URL(response.url());
    return url.pathname === "/api/craft" && url.searchParams.get("name") === name &&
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
    decodeURIComponent(new URL(result.url()).pathname) === `/api/recipe/${candidate.recipeId}` &&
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


async function switchRecipe(page: Page, choices: number) {
  if (choices < 2) return false;
  const trigger = planning(page).getByRole("button", { name: new RegExp("^" + config.scenario.child + "の製作レシピ:") });
  await trigger.click();
  const items = page.getByRole("menuitem");
  await expect(items).toHaveCount(choices);
  const labels = await items.evaluateAll(nodes => nodes.map(node => node.getAttribute("aria-current")));
  const original = labels.indexOf("true");
  expect(original).toBeGreaterThanOrEqual(0);
  const other = (original + 1) % choices;
  await items.nth(other).click();
  await expect(items).toHaveCount(0);
  await trigger.click();
  await expect(items.nth(other)).toHaveAttribute("aria-current", "true");
  await items.nth(original).click();
  await expect(items).toHaveCount(0);
  return true;
}

export async function interaction(page: Page) {
  const scenario = config.scenario;
  const root = await selectRecipe(page, scenario.root);
  const choices = root.materials.find(m => m.itemName === scenario.child)?.recipes ?? [];
  const id = choices.map(r => r.recipeId).sort()[0];
  if (!id) throw new Error("Missing intermediate recipe");
  await register(page, scenario.initial);
  const child = await selectRecipe(page, scenario.child, id);
  await register(page, scenario.initial);
  const entries = list(page).getByRole("button");
  await expect(entries).toHaveCount(2);
  const plate = entries.filter({ hasText: scenario.root });
  await plate.click();
  await quantity(page).fill(String(scenario.updated));
  await quantity(page).blur();
  await expect(plate).toContainText("× " + scenario.updated);
  const recipeSwitched = await switchRecipe(page, choices.length);

  const leaf = child.materials.find(m => !m.isCraftable && !m.isCrystal);
  if (!leaf) throw new Error("Missing leaf material");
  await screen(page, "調達");
  await materialCheck(page, leaf.itemName).check();
  await screen(page, "製作");
  await craftCheck(page, child).check();
  await screen(page, "計画");
  await entries.filter({ hasText: scenario.child }).click();
  await planning(page).getByRole("button", { name: "製作リストから削除" }).click();
  await expect(entries).toHaveCount(1);
  await expect(plate).toBeVisible();
  await planning(page).getByRole("button", { name: "すべて削除" }).click();
  await expect(list(page).getByText("製作品が登録されていません")).toBeVisible();
  return { root: root.recipeId, child: child.recipeId, material: leaf.itemName,
    recipeChoices: choices.length, recipeSwitched };
}
