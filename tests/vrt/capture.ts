import { expect, type Page } from "@playwright/test";

type Story = { id: string; tags?: string[] };
type Viewport = { name: string; width: number; height: number };

export const colorSchemes = ["light", "dark"] as const;
type ColorScheme = (typeof colorSchemes)[number];

export async function captureStory(page: Page, story: Story, viewport: Viewport, colorScheme: ColorScheme) {
  await page.setViewportSize({ width: viewport.width, height: viewport.height });
  await page.emulateMedia({ colorScheme });
  await page.goto(`/iframe.html?id=${encodeURIComponent(story.id)}&viewMode=story&globals=colorScheme:${colorScheme}`);
  await expect(page.locator("#storybook-root")).toBeAttached();
  // Stories with asynchronous play interactions must finish before their visual state is captured.
  if (story.tags?.includes("vrt-async")) {
    await expect(page.locator("html")).toHaveAttribute("data-vrt-ready", story.id);
  }
  await expect(page.locator("html")).toHaveAttribute("data-mantine-color-scheme", colorScheme);
  if (story.tags?.includes("vrt-modal") || story.tags?.includes("vrt-drawer")) {
    await expect(page.getByRole("dialog")).toBeVisible();
  } else if (story.tags?.includes("vrt-menu")) {
    await expect(page.getByRole("menu")).toBeVisible();
  } else {
    await expect(page.locator("#storybook-root")).toBeVisible();
  }
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(Array.from(document.images).map(async (img) => {
      if (img.complete) return;
      await new Promise<void>((resolve) => {
        img.addEventListener("load", () => resolve(), { once: true });
        img.addEventListener("error", () => resolve(), { once: true });
      });
    }));
  });
  await expect(page).toHaveScreenshot(`${story.id}--${viewport.name}--${colorScheme}.png`, {
    animations: "disabled", caret: "hide", fullPage: true,
  });
}
