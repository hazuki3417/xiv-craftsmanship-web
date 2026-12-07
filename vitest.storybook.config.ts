import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import { playwright } from "@vitest/browser-playwright";
import { responsiveViewports } from "./.storybook/responsiveViewports";
import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";

export default defineConfig({
  plugins: [storybookTest({
    tags: { include: ["interaction"] },
    configDir: fileURLToPath(new URL("./.storybook", import.meta.url)),
  })],
  test: {
    name: "storybook-interaction",
    testTimeout: 30_000,
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: Object.values(responsiveViewports).map(({ name, width, height }) => ({
        browser: "chromium" as const, name: `chromium-${name}`, viewport: { width, height },
      })),
    },
    setupFiles: [".storybook/vitest.setup.ts"],
  },
});
