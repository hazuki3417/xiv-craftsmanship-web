
/** @param {import("playwright").Page} page */
export async function initialLoad(page, reload = false) {
  const response = await (reload ? page.reload() : page.goto("/"));
  if (!response?.ok()) throw new Error("Page load failed: " + response?.status());
  const plan = page.getByRole("region", { name: "計画画面" });
  await plan.getByRole("textbox", { name: "アイテム名" }).waitFor();
  await plan.getByText("製作品が登録されていません").first().waitFor();
}
