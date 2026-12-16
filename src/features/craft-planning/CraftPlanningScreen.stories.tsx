import { useCallback, useState } from "react"
import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { expect, userEvent, waitFor, within } from "storybook/test"
import { planningReducer } from "@/application/planning/reducer"
import { calculatePlan } from "@/domain/bom/calculate"
import type { Recipe } from "@/domain/bom/model"
import { emptyPlanningState, type PlanningState } from "@/domain/planning/model"
import type { PlanningWorkspace } from "@/features/workspace/usePlanningWorkspace"
import { CraftPlanningScreen } from "./CraftPlanningScreen"

const first: Recipe = {
  recipeId: "first",
  itemId: "first-item",
  itemName: "検証製作品A",
  job: "鍛冶師",
  craftLevel: 1,
  pieces: 1,
  materials: [
    {
      itemId: "ore",
      itemName: "検証素材A",
      quantity: 2,
      usage: "material",
      isCraftable: false,
      isCrystal: false,
      recipes: [],
    },
  ],
}
const second: Recipe = {
  ...first,
  recipeId: "second",
  itemId: "second-item",
  itemName: "検証製作品B",
  materials: [
    { ...first.materials[0], itemId: "other", itemName: "検証素材B" },
  ],
}
const recipes: Readonly<Record<string, Recipe>> = { first, second }
const search = async () => ({ items: [], hasMore: false })
const searchRecipe = async () => {}
const retryRestore = () => {}

function InteractivePlanning() {
  const [state, setState] = useState<PlanningState>(() => ({
    ...emptyPlanningState(),
    registered: [
      { recipeId: "first", quantity: 2, selectedRecipeIds: {} },
      { recipeId: "second", quantity: 3, selectedRecipeIds: {} },
    ],
  }))
  const dispatch: PlanningWorkspace["dispatch"] = useCallback((action) => {
    setState((previous) => planningReducer(previous, action))
    return true
  }, [])
  return (
    <CraftPlanningScreen
      search={search}
      workspace={{
        state,
        recipes,
        status: "ready",
        error: null,
        calculationError: null,
        plans: state.registered.map((product) =>
          calculatePlan({
            recipe: recipes[product.recipeId],
            requiredQuantity: product.quantity,
            selectedRecipeIds: product.selectedRecipeIds,
          }),
        ),
        previewPlan: null,
        dispatch,
        searchRecipe,
        retryRestore,
      }}
    />
  )
}

const meta = {
  title: "Features/CraftPlanning/Screen",
  component: InteractivePlanning,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof InteractivePlanning>
export default meta
type Story = StoryObj<typeof meta>

export const SelectionAndQuantityUpdates: Story = {
  tags: ["interaction"],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const select = async (name: string) => {
      const back = canvas.queryByRole("button", {
        name: "製作リストへ戻る",
      })
      if (back) await userEvent.click(back)
      await userEvent.click(
        canvas.getByRole("button", { name: new RegExp(name) }),
      )
      await waitFor(() =>
        expect(canvas.getByRole("heading", { name })).toBeVisible(),
      )
    }
    const update = async (value: string) => {
      const input = canvas.getByLabelText("希望数量")
      await userEvent.clear(input)
      await userEvent.type(input, value)
      await userEvent.tab()
      await expect(input).toHaveValue(value)
    }
    const bom = () =>
      within(canvas.getByRole("region", { name: "必要素材の内訳" }))

    await select("検証製作品A")
    await update("5")
    await expect(bom().getByText("× 10")).toBeVisible()
    await select("検証製作品B")
    await expect(canvas.getByLabelText("希望数量")).toHaveValue("3")
    await expect(bom().getByText("検証素材B")).toBeVisible()
    await update("7")
    await expect(bom().getByText("× 14")).toBeVisible()
    await select("検証製作品A")
    await expect(canvas.getByLabelText("希望数量")).toHaveValue("5")
    await expect(bom().getByText("検証素材A")).toBeVisible()
    await expect(bom().getByText("× 10")).toBeVisible()
  },
}
