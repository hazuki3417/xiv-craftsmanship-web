import { Text } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ApplicationHeader } from "../ApplicationHeader/ApplicationHeader";
import { ApplicationShell } from "./ApplicationShell";

const meta = {
  title: "Features/Application Shell",
  component: ApplicationShell,
  parameters: { layout: "fullscreen" },
  args: {
    header: <ApplicationHeader />,
    children: <Text>コンテンツ領域</Text>,
  },
} satisfies Meta<typeof ApplicationShell>;

export default meta;
type Story = StoryObj<typeof meta>;

export const VisualDefault: Story = {
  name: "Visual · Default",
  tags: ["visual", "vrt"],
};
