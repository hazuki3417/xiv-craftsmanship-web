import "@mantine/core/styles.css";
import "@xyflow/react/dist/style.css";
import type { Preview } from "@storybook/nextjs-vite";
import { MantineProvider } from "@mantine/core";
import { theme } from "../src/lib/theme";

const preview: Preview = {
  decorators: [(Story) => (
    <MantineProvider theme={theme}>
      <Story />
    </MantineProvider>
  )],
};

export default preview;
