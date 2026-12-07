import { expect, test } from "@playwright/test";

test("実データの製作品を検索し、レシピ詳細と必要素材を表示する", async ({ page }) => {
  await page.goto("/");
  const input = page.getByRole("textbox", { name: "アイテム名", exact: true });
  await expect(input).toBeVisible();

  const searchResponse = page.waitForResponse((response) => {
    const url = new URL(response.url());
    return url.pathname === "/api/crafts" &&
      url.searchParams.get("name") === "インゴット" &&
      response.request().method() === "GET";
  });
  await input.fill("インゴット");
  const search = await searchResponse;
  expect(search.status()).toBe(200);
  const { items } = await search.json() as {
    items: { recipeId: string; name: string }[];
  };
  expect(items.length).toBeGreaterThan(0);
  const item = items[0];
  expect(item.name).toContain("インゴット");
  expect(item.recipeId).toBeTruthy();

  const option = page.getByRole("option").filter({
    has: page.getByText(item.name, { exact: true }),
  }).first();
  await expect(option).toBeVisible();

  const detailResponse = page.waitForResponse((response) => {
    const url = new URL(response.url());
    return decodeURIComponent(url.pathname) === `/api/recipes/${item.recipeId}` &&
      response.request().method() === "GET";
  });
  await option.click();
  const detail = await detailResponse;
  expect(detail.status()).toBe(200);
  const recipe = await detail.json() as {
    recipeId: string;
    itemName: string;
    materials: unknown[];
  };
  expect(recipe.recipeId).toBe(item.recipeId);
  expect(recipe.itemName).toBe(item.name);
  expect(recipe.materials.length).toBeGreaterThan(0);

  await expect(page.getByRole("heading", { name: item.name, exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "必要素材の内訳" })).toBeVisible();
  await expect(page.getByRole("button", { name: "製作リストに追加" })).toBeEnabled();
});
