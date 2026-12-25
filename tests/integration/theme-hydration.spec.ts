import { expect, test } from "@playwright/test";

const storageKey = "mantine-color-scheme-value";
const cases = [
  { name: "初回アクセス・OS light", saved: null, system: "light" },
  { name: "初回アクセス・OS dark", saved: null, system: "dark" },
  { name: "保存済み light・OS dark", saved: "light", system: "dark" },
  { name: "保存済み dark・OS light", saved: "dark", system: "light" },
] as const;

for (const { name, saved, system } of cases) {
  test(`${name}：Hydrationとテーマ切替・復元`, async ({ page }) => {
    const hydrationErrors: string[] = [];
    const recordHydrationError = (message: string) => {
      if (/hydrat|Minified React error #(?:418|423|425)\b/i.test(message)) {
        hydrationErrors.push(message);
      }
    };
    page.on("pageerror", (error) => recordHydrationError(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") recordHydrationError(message.text());
    });

    await page.emulateMedia({ colorScheme: system });
    if (saved !== null) {
      await page.addInitScript(({ key, value }) => {
        if (localStorage.getItem(key) === null) localStorage.setItem(key, value);
      }, { key: storageKey, value: saved });
    }

    await page.goto("/");
    const initial = saved ?? system;
    const next = initial === "dark" ? "light" : "dark";
    const labelFor = (scheme: "light" | "dark") =>
      scheme === "dark" ? "ダークモードに切り替える" : "ライトモードに切り替える";
    const html = page.locator("html");
    const toggle = page.getByRole("button", { name: labelFor(next), exact: true });
    const reverse = page.getByRole("button", { name: labelFor(initial), exact: true });

    await expect(html).toHaveAttribute("data-mantine-color-scheme", initial);
    await expect(toggle).toBeVisible();
    await expect(reverse).toHaveCount(0);
    await toggle.click();
    await expect(html).toHaveAttribute("data-mantine-color-scheme", next);
    await expect(reverse).toBeVisible();
    await expect(reverse).toBeFocused();
    await expect.poll(() => page.evaluate((key) => localStorage.getItem(key), storageKey)).toBe(next);

    await page.reload();
    await expect(html).toHaveAttribute("data-mantine-color-scheme", next);
    await expect(reverse).toBeVisible();
    await expect(toggle).toHaveCount(0);
    await reverse.focus();
    await page.keyboard.press("Enter");
    await expect(html).toHaveAttribute("data-mantine-color-scheme", initial);
    await expect(toggle).toBeFocused();
    expect(hydrationErrors).toEqual([]);
  });
}
