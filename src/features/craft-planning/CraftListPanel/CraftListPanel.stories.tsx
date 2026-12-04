import { Box } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { CraftListPanel } from "./CraftListPanel";

const recipes = {
  first: { recipeId: "first", itemId: "ingot", itemName: "コバルトインゴット", job: "鍛冶師", craftLevel: 42, pieces: 1, materials: [] },
  second: { recipeId: "second", itemId: "ingot", itemName: "コバルトインゴット", job: "甲冑師", craftLevel: 42, pieces: 1, materials: [] },
  third: { recipeId: "third", itemId: "armor", itemName: "ディープゴールド・ディフェンダーチェストピース", job: "甲冑師", craftLevel: 72, pieces: 1, materials: [] },
};
const products = [
  { recipeId: "first", quantity: 5, selectedRecipeIds: {} },
  { recipeId: "second", quantity: 999, selectedRecipeIds: {} },
  { recipeId: "third", quantity: 1, selectedRecipeIds: {} },
];
const meta = {
  title: "Features/CraftPlanning/CraftListPanel",
  component: CraftListPanel,
  decorators: [(Story) => <Box maw={340}><Story /></Box>],
  args: { recipes, products, selectedRecipeId: "first", onSelect: fn(), onClear: fn() },
} satisfies Meta<typeof CraftListPanel>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Selected: Story = { tags: ["vrt"] };
export const Unselected: Story = { tags: ["vrt"], args: { selectedRecipeId: undefined } };
export const Empty: Story = { tags: ["vrt"], args: { products: [], selectedRecipeId: undefined } };
export const InteractionSelect: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: /甲冑師.*999/ }));
    await expect(args.onSelect).toHaveBeenCalledWith("second");
    await userEvent.click(canvas.getByRole("button", { name: "すべて削除" }));
    await expect(args.onClear).toHaveBeenCalledTimes(1);
    await expect(canvas.queryByRole("dialog")).not.toBeInTheDocument();
  },
};
