import { test } from "@playwright/test";
import { responsiveViewports } from "../../.storybook/responsiveViewports";
import { captureStory, colorSchemes } from "./capture";

type StoryEntry = { id: string; type: string; tags?: string[] };
async function getVrtStories(): Promise<StoryEntry[]> {
  const endpoint = "http://127.0.0.1:6006/index.json";
  const deadline = Date.now() + 120_000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(endpoint, { signal: AbortSignal.timeout(5000) });
      if (response.ok) {
        const index = (await response.json()) as { entries?: Record<string, StoryEntry> };
        const stories = Object.values(index.entries ?? {})
          .filter((entry) => entry.type === "story" && entry.tags?.includes("vrt"))
          .sort((a, b) => a.id.localeCompare(b.id));
        return stories;
      }
    } catch (error) {
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error("Storybook index.json was unavailable after 120 seconds");
}
const stories = await getVrtStories();
if (stories.length === 0) {
  // The UI is provisional: until visual contracts are approved, no screenshot is expected.
  test.skip("No VRT-tagged stories have been approved yet", () => {});
}
for (const story of stories) {
  for (const viewport of Object.values(responsiveViewports)) {
    for (const colorScheme of colorSchemes) {
      test(`${story.id} / ${viewport.name} / ${colorScheme}`, async ({ page }) => {
        await captureStory(page, story, viewport, colorScheme);
      });
    }
  }
}
