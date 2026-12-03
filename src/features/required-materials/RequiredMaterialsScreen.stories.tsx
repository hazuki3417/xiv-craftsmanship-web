import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { calculatePlan } from "@/domain/bom/calculate";
import { demoRecipe, DEMO_RECIPE_ID } from "@/infrastructure/api/recipeGateway";
import type { PlanningWorkspace } from "@/features/workspace/usePlanningWorkspace";
import { RequiredMaterialsScreen } from "./RequiredMaterialsScreen";

const recipe = demoRecipe();
const workspace: PlanningWorkspace = {
  status: "ready",
  state: {
    registered: [{ recipeId: DEMO_RECIPE_ID, quantity: 3, selectedRecipeIds: {} }],
    acquiredItemIds: ["raw-part"],
    planRevision: 1,
    editor: { mode: "registered", recipeId: DEMO_RECIPE_ID },
  },
  error: null,
  calculationError: null,
  recipes: { [DEMO_RECIPE_ID]: recipe },
  plans: [calculatePlan({ recipe, requiredQuantity: 3 })],
  previewPlan: null,
  dispatch: fn(),
  searchRecipe: async () => {},
  retryRestore: () => {},
};

const meta = {
  title: "Features/RequiredMaterials/RequiredMaterialsScreen",
  component: RequiredMaterialsScreen,
  args: { workspace, onGoToPlanning: fn() },
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof RequiredMaterialsScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const VisualDefault: Story = { tags: ["vrt"] };

export const InteractionFilter: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole("textbox", { name: "素材名で検索" }), "Fire");
    await expect(canvas.getByText("Fire Crystal")).toBeVisible();
    await expect(canvas.queryByText("Raw Part")).not.toBeInTheDocument();
  },
};

export const InteractionAcquired: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("checkbox", { name: "Fire Crystalの調達済みチェック" }));
    await expect(args.workspace.dispatch).toHaveBeenCalledWith({
      type: "toggleAcquired",
      itemId: "fire-crystal",
      availableItemIds: expect.arrayContaining(["fire-crystal", "raw-part", "crafted-part"]),
    });
  },
};
