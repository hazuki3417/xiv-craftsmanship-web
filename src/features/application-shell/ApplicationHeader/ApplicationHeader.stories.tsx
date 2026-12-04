import { AppShell } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";
import { ApplicationHeader } from "./ApplicationHeader";

const meta = {
  title: "Features/Application Shell/Header",
  component: ApplicationHeader,
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <AppShell header={{ height: 40 }} mih={40}>
        <Story />
      </AppShell>
    ),
  ],
} satisfies Meta<typeof ApplicationHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Light: Story = {
  name: "Visual · Light",
  tags: ["visual", "vrt"],
  parameters: { colorScheme: "light" },
};

export const Dark: Story = {
  name: "Visual · Dark",
  tags: ["visual", "vrt"],
  parameters: { colorScheme: "dark" },
};

export const ToggleColorScheme: Story = {
  name: "Interaction · Toggle color scheme",
  tags: ["interaction"],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const darkLabel = "ダークモードに切り替える";
    const lightLabel = "ライトモードに切り替える";
    const initial = canvasElement.ownerDocument.documentElement;
    const isDark = initial.getAttribute("data-mantine-color-scheme") === "dark";
    const from = isDark ? lightLabel : darkLabel;
    const to = isDark ? darkLabel : lightLabel;

    await userEvent.click(await canvas.findByRole("button", { name: from }));
    await expect(initial).toHaveAttribute("data-mantine-color-scheme", isDark ? "light" : "dark");
    await userEvent.click(await canvas.findByRole("button", { name: to }));
    await expect(initial).toHaveAttribute("data-mantine-color-scheme", isDark ? "dark" : "light");
  },
};
