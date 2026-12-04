import { useState } from "react";
import { Box } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { calculatePlan } from "@/domain/bom/calculate";
import type { Recipe } from "@/domain/bom/model";
import { CraftDetailPanel, type CraftDetailPanelProps } from "./CraftDetailPanel";

const recipe: Recipe = {
  recipeId: "1", itemId: "1", itemName: "コバルトインゴット", job: "鍛冶師", craftLevel: 42, pieces: 3,
  materials: [{ itemId: "2", itemName: "素材A", quantity: 2, usage: "material", isCraftable: false, isCrystal: false, recipes: [] }],
};
const product = { recipeId: recipe.recipeId, quantity: 10, selectedRecipeIds: {} };
const plan = calculatePlan({ recipe, requiredQuantity: product.quantity });

function InteractivePanel(args: CraftDetailPanelProps) {
  const [quantity, setQuantity] = useState(args.product?.quantity ?? 1);
  return <CraftDetailPanel {...args}
    product={args.product ? { ...args.product, quantity } : undefined}
    plan={args.recipe && args.product ? calculatePlan({ recipe: args.recipe, requiredQuantity: quantity }) : null}
    onQuantityChange={(value) => { setQuantity(value); args.onQuantityChange(value); }}
  />;
}

const meta = {
  title: "Features/CraftPlanning/CraftDetailPanel",
  component: CraftDetailPanel,
  decorators: [(Story) => <Box maw={560}><Story /></Box>],
  args: { mode: "preview", product, recipe, plan, onQuantityChange: fn(), onRecipeChange: fn(), onAdd: fn(), onRemove: fn() },
} satisfies Meta<typeof CraftDetailPanel>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Unselected: Story = { tags: ["visual", "vrt"], args: { mode: "none", product: undefined, recipe: undefined, plan: null } };
export const Preview: Story = { tags: ["visual", "vrt"] };
export const Registered: Story = { tags: ["visual", "vrt"], args: { mode: "registered" } };
export const LongName: Story = { tags: ["visual", "vrt"], args: { recipe: { ...recipe, itemName: "ディープゴールド・ディフェンダーチェストピース" } } };
export const BreakdownExpanded: Story = {
  tags: ["visual", "vrt"],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "計算内訳" }));
    await expect(canvas.getByText("余剰数量")).toBeVisible();
  },
};
export const QuantityInteraction: Story = {
  tags: ["interaction"],
  render: (args) => <InteractivePanel {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByLabelText("希望数量");
    await expect(canvas.getByRole("button", { name: "計算内訳" })).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(canvas.getByRole("button", { name: "計算内訳" }));
    await expect(canvas.getByText("2個", { exact: true })).toBeVisible();
    await userEvent.clear(input);
    await userEvent.type(input, "12");
    await expect(canvas.getByText("0個", { exact: true })).toBeVisible();
    await expect(canvas.getByText("× 8", { exact: true })).toBeVisible();
    await userEvent.clear(input);
    await userEvent.tab();
    await expect(input).toHaveValue("12");
  },
};
export const UnselectedInteraction: Story = {
  tags: ["interaction"],
  args: Unselected.args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "製作リストに追加" })).toBeDisabled();
    await expect(canvas.queryByLabelText("希望数量")).not.toBeInTheDocument();
  },
};
export const AddInteraction: Story = {
  tags: ["interaction"],
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "製作リストに追加" }));
    await expect(args.onAdd).toHaveBeenCalledTimes(1);
  },
};
export const RemoveInteraction: Story = {
  tags: ["interaction"],
  args: { mode: "registered" },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "製作リストから削除" }));
    await expect(args.onRemove).toHaveBeenCalledTimes(1);
  },
};
