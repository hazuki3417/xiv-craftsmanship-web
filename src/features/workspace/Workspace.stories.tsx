import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { planningReducer } from "@/application/planning/reducer";
import { calculatePlan } from "@/domain/bom/calculate";
import type { Recipe } from "@/domain/bom/model";
import { emptyPlanningState, type PlanningState } from "@/domain/planning/model";
import type { CraftSearch } from "@/infrastructure/api/searchCrafts";
import type { PlanningWorkspace } from "./usePlanningWorkspace";
import { WorkspaceView } from "./Workspace";

const material: Recipe["materials"][number] = {
  itemId: "ore", itemName: "コバルト鉱", quantity: 2, usage: "material",
  isCraftable: false, isCrystal: false, recipes: [],
};
const part: Recipe = {
  recipeId: "part-a", itemId: "part", itemName: "コバルトインゴット",
  job: "鍛冶師", craftLevel: 42, pieces: 2, materials: [material],
};
const recipe: Recipe = {
  recipeId: "armor", itemId: "armor-item", itemName: "コバルトキュイラス",
  job: "甲冑師", craftLevel: 45, pieces: 1,
  materials: [{
    itemId: "part", itemName: "コバルトインゴット", quantity: 3, usage: "material",
    isCraftable: true, isCrystal: false,
    recipes: [part, { ...part, recipeId: "part-b", job: "甲冑師", materials: [{ ...material, quantity: 3 }] }],
  }],
};
const recipes = { [recipe.recipeId]: recipe };
const product = { recipeId: recipe.recipeId, quantity: 5, selectedRecipeIds: {} };
const candidate = { recipeId: recipe.recipeId, name: recipe.itemName ?? "アイテム名未取得", job: recipe.job, craftLevel: recipe.craftLevel ?? 0 };
const search: CraftSearch = async name => ({ items: candidate.name.includes(name) ? [candidate] : [], hasMore: false });
const initial = emptyPlanningState();
const registered: PlanningState = {
  ...initial, registered: [product], editor: { mode: "registered", recipeId: recipe.recipeId },
};
const preview: PlanningState = { ...initial, editor: { mode: "preview", product } };

function createWorkspace(state: PlanningState): PlanningWorkspace {
  return {
    status: "ready", state, recipes, error: null, calculationError: null,
    plans: state.registered.map(p => calculatePlan({ recipe, requiredQuantity: p.quantity, selectedRecipeIds: p.selectedRecipeIds })),
    previewPlan: state.editor.mode === "preview"
      ? calculatePlan({ recipe, requiredQuantity: state.editor.product.quantity, selectedRecipeIds: state.editor.product.selectedRecipeIds })
      : null,
    dispatch: () => true, searchRecipe: async () => {}, retryRestore: () => {},
  };
}

function InteractiveWorkspace({ workspace }: { workspace: PlanningWorkspace }) {
  const [state, setState] = useState(workspace.state);
  return <WorkspaceView search={search} workspace={{
    ...createWorkspace(state),
    dispatch: action => { setState(previous => planningReducer(previous, action)); return true; },
    searchRecipe: async id => {
      if (id === recipe.recipeId) setState(previous => planningReducer(previous, {
        type: "openPreview", product: { ...product, quantity: 1 },
      }));
    },
  }} />;
}

const meta = {
  title: "Features/Workspace",
  component: WorkspaceView,
  parameters: { layout: "fullscreen" },
  args: { workspace: createWorkspace(initial), search },
} satisfies Meta<typeof WorkspaceView>;
export default meta;
type Story = StoryObj<typeof meta>;

export const EmptyPlanning: Story = { tags: ["visual", "vrt"] };
export const PreviewPlanning: Story = { tags: ["visual", "vrt"], args: { workspace: createWorkspace(preview) } };
export const RegisteredPlanning: Story = { tags: ["visual", "vrt"], args: { workspace: createWorkspace(registered) } };
export const Procurement: Story = {
  tags: ["visual", "vrt"],
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByText("調達", { exact: true }));
  },
};
export const Crafting: Story = {
  tags: ["visual", "vrt"],
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByText("製作", { exact: true }));
  },
};
export const PlanningInteraction: Story = {
  tags: ["interaction"],
  render: args => <InteractiveWorkspace workspace={args.workspace} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const searchInput = canvas.getByRole("textbox", { name: "アイテム名" });
    await userEvent.type(searchInput, "コバルト");
    await waitFor(() => expect(body.getByRole("option", { name: /コバルトキュイラス/ })).toBeVisible());
    await userEvent.click(body.getByRole("option", { name: /コバルトキュイラス/ }));
    const quantity = canvas.getByLabelText("希望数量");
    await userEvent.clear(quantity);
    await userEvent.type(quantity, "5");
    await userEvent.click(canvas.getByRole("button", { name: "製作リストに追加" }));
    await waitFor(() => expect(canvas.getByRole("button", { name: "製作リストから削除" })).toBeVisible());
    await userEvent.click(canvas.getByText("コバルトインゴット", { exact: true }));
    await waitFor(() => {
      const collapsedOre = canvas.queryByText("コバルト鉱", { exact: true });
      if (collapsedOre) expect(collapsedOre).not.toBeVisible();
    });
    for (const segment of ["調達", "製作"]) {
      await userEvent.click(canvas.getByText(segment, { exact: true }));
      await expect(canvas.queryByRole("heading", { name: "製作リスト" })).not.toBeInTheDocument();
      await expect(canvas.queryByRole("region", { name: "必要素材の内訳" })).not.toBeInTheDocument();
    }
    await userEvent.click(canvas.getByText("計画", { exact: true }));
    await waitFor(() => expect(canvas.getByLabelText("希望数量")).toBeVisible());
    await expect(quantity).toHaveValue("5");
    await expect(searchInput).toHaveValue("コバルト");
    await waitFor(() => {
      const ore = canvas.queryByText("コバルト鉱", { exact: true });
      if (ore) expect(ore).not.toBeVisible();
    });
    await userEvent.click(canvas.getByText("コバルトインゴット", { exact: true }));
    await waitFor(() => expect(canvas.getByText("コバルト鉱", { exact: true })).toBeVisible());
    await userEvent.click(canvas.getByRole("button", { name: "製作リストから削除" }));
    await waitFor(() => expect(canvas.getByText("製作品が登録されていません")).toBeVisible());
  },
};
