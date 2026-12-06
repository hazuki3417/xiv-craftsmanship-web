import "@mantine/core/styles.css";
import type { Preview } from "@storybook/nextjs-vite";
import { MantineProvider } from "@mantine/core";
import { theme } from "../src/providers/theme";

const preview: Preview = {
  globalTypes: {
    colorScheme: {
      description: "Color scheme",
      toolbar: { icon: "paintbrush", items: ["light", "dark"] },
    },
  },
  initialGlobals: { colorScheme: "light" },
  parameters: {
    layout: "padded",
    options: {
      storySort: (a, b) => {
        if (a.title !== b.title) return 0;
        const group = (name = "") =>
          name.startsWith("Visual ·") ? 0 : name.startsWith("Interaction ·") ? 1 : 2;
        return group(a.name) - group(b.name);
      },
    },
    controls: {
      matchers: { color: /(background|color)$/i, date: /Date$/i },
    },
    a11y: { test: "todo" },
  },
  decorators: [(Story, context) => (
    <MantineProvider
      theme={theme}
      defaultColorScheme="light"
      forceColorScheme={context.parameters.colorScheme === "dark" || context.parameters.colorScheme === "light"
        ? context.parameters.colorScheme
        : context.globals.colorScheme === "dark" ? "dark" : "light"}
    >
      <Story />
    </MantineProvider>
  )],
};

export default preview;
