import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { QuantityEditor } from "./QuantityEditor";

const meta = {
  title: "Features/CraftPlanning/QuantityEditor",
  component: QuantityEditor,
  args: { quantity: 3, onCommit: fn() },
  parameters: { layout: "padded" },
} satisfies Meta<typeof QuantityEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Visual states are static and separate from interaction tests. */
export const VisualDefault: Story = { tags: ["vrt"] };

export const InteractionValidQuantity: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole("textbox", { name: "完成品の希望数量" });
    await userEvent.clear(input);
    await userEvent.type(input, "25");
    await userEvent.tab();
    await expect(args.onCommit).toHaveBeenCalledWith(25);
  },
};

export const InteractionInvalidQuantity: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole("textbox", { name: "完成品の希望数量" });
    await userEvent.clear(input);
    await userEvent.type(input, "1000");
    await userEvent.tab();
    await expect(args.onCommit).not.toHaveBeenCalled();
    await expect(input).toHaveValue("3");
  },
};
