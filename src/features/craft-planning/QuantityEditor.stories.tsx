import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { QuantityEditor } from "./QuantityEditor";

const meta = {
  title: "Features/CraftPlanning/QuantityEditor",
  component: QuantityEditor,
  args: { quantity: 3, onCommit: fn(() => true) },
  parameters: { layout: "padded" },
} satisfies Meta<typeof QuantityEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Visual states are static and separate from interaction tests. */
export const VisualDefault: Story = { tags: ["visual", "vrt"] };

export const InteractionValidQuantity: Story = {
  tags: ["interaction"],
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole("textbox", { name: "希望数量" });
    await userEvent.clear(input);
    await userEvent.type(input, "25");
    await expect(args.onCommit).toHaveBeenLastCalledWith(25);
    await userEvent.tab();
  },
};

export const InteractionInvalidQuantity: Story = {
  tags: ["interaction"],
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole("textbox", { name: "希望数量" });
    await userEvent.clear(input);
    // Paste an invalid value atomically; typing valid prefixes commits them immediately.
    await userEvent.paste("1000");
    await expect(args.onCommit).not.toHaveBeenCalled();
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await userEvent.tab();
    await expect(input).toHaveValue("3");
  },
};
