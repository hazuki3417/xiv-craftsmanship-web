import { useState } from "react"
import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { expect, userEvent, waitFor, within } from "storybook/test"
import {
  boundaryBulkParts,
  boundaryProducts,
  searchMockCatalog,
} from "@/infrastructure/api/mocks/catalog"
import { validateRecipe } from "@/infrastructure/api/validateRecipe"
import { aggregateCrafting } from "@/domain/bom/aggregateCrafting"
import { aggregateMaterials } from "@/domain/bom/aggregate"
import { planningReducer } from "@/application/planning/reducer"
import { calculatePlan } from "@/domain/bom/calculate"
import type { Recipe } from "@/domain/bom/model"
import { emptyPlanningState, type PlanningState } from "@/domain/planning/model"
import type { CraftSearch } from "@/infrastructure/api/searchCrafts"
import type { PlanningWorkspace } from "./usePlanningWorkspace"
import { WorkspaceView } from "./Workspace"
import { nextCraftingResetNotice } from "./craftingProjection"
import { nextProcurementResetNotice } from "./procurementProjection"
import { StartupSequence } from "./startup/StartupSequence"

const material: Recipe["materials"][number] = {
  itemId: "ore",
  itemName: "コバルト鉱",
  quantity: 2,
  usage: "material",
  isCraftable: false,
  isCrystal: false,
  recipes: [],
}
const part: Recipe = {
  recipeId: "part-a",
  itemId: "part",
  itemName: "コバルトインゴット",
  job: "鍛冶師",
  craftLevel: 42,
  pieces: 2,
  materials: [material],
}
const recipe: Recipe = {
  recipeId: "armor",
  itemId: "armor-item",
  itemName: "コバルトキュイラス",
  job: "甲冑師",
  craftLevel: 45,
  pieces: 1,
  materials: [
    {
      itemId: "part",
      itemName: "コバルトインゴット",
      quantity: 3,
      usage: "material",
      isCraftable: true,
      isCrystal: false,
      recipes: [
        part,
        {
          ...part,
          recipeId: "part-b",
          job: "甲冑師",
          materials: [{ ...material, quantity: 3 }],
        },
      ],
    },
  ],
}
const recipes = { [recipe.recipeId]: recipe }
const product = {
  recipeId: recipe.recipeId,
  quantity: 5,
  selectedRecipeIds: {},
}
const candidate = {
  recipeId: recipe.recipeId,
  name: recipe.itemName ?? "アイテム名未取得",
  job: recipe.job,
  craftLevel: recipe.craftLevel ?? 0,
}
const search: CraftSearch = async (name) => ({
  items: candidate.name.includes(name) ? [candidate] : [],
  hasMore: false,
})
const initial = emptyPlanningState()
const registered: PlanningState = {
  ...initial,
  registered: [product],
  editor: { mode: "registered", recipeId: recipe.recipeId },
}
const preview: PlanningState = {
  ...initial,
  editor: { mode: "preview", product },
}

function createWorkspace(state: PlanningState): PlanningWorkspace {
  return {
    status: "ready",
    state,
    recipes,
    error: null,
    calculationError: null,
    plans: state.registered.map((p) =>
      calculatePlan({
        recipe,
        requiredQuantity: p.quantity,
        selectedRecipeIds: p.selectedRecipeIds,
      }),
    ),
    previewPlan:
      state.editor.mode === "preview"
        ? calculatePlan({
            recipe,
            requiredQuantity: state.editor.product.quantity,
            selectedRecipeIds: state.editor.product.selectedRecipeIds,
          })
        : null,
    dispatch: () => true,
    searchRecipe: async () => {},
    retryRestore: () => {},
  }
}

function InteractiveWorkspace({ workspace }: { workspace: PlanningWorkspace }) {
  const [{ state, notice, craftingNotice }, setSession] = useState({
    state: workspace.state,
    notice: false,
    craftingNotice: false,
  })
  const dispatch: PlanningWorkspace["dispatch"] = (action) => {
    setSession((previous) => {
      const next = planningReducer(previous.state, action)
      return {
        state: next,
        notice: nextProcurementResetNotice(
          previous.state,
          next,
          previous.notice,
        ),
        craftingNotice: nextCraftingResetNotice(
          previous.state,
          next,
          previous.craftingNotice,
        ),
      }
    })
    return true
  }
  return (
    <WorkspaceView
      search={search}
      workspace={{
        ...createWorkspace(state),
        procurementResetNotice: notice,
        craftingResetNotice: craftingNotice,
        dispatch,
        searchRecipe: async (id) => {
          if (id === recipe.recipeId)
            dispatch({
              type: "openPreview",
              product: { ...product, quantity: 1 },
            })
        },
      }}
    />
  )
}

const meta = {
  title: "Features/Workspace",
  component: WorkspaceView,
  parameters: { layout: "fullscreen" },
  args: { workspace: createWorkspace(initial), search },
} satisfies Meta<typeof WorkspaceView>
export default meta
type Story = StoryObj<typeof meta>

export const EmptyPlanning: Story = { tags: ["visual", "vrt"] }
export const Startup: Story = {
  tags: ["interaction"],
  render: (args) => (
    <StartupSequence status={args.workspace.status}>
      <WorkspaceView {...args} />
    </StartupSequence>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const splash = () =>
      canvas.queryByRole("status", {
        name: "アプリケーションを読み込んでいます",
      })
    const navigation = () =>
      canvas.queryByRole("navigation", { name: "画面を選択" })
    await expect(splash()).toBeVisible()
    await expect(navigation()).not.toBeInTheDocument()
    await waitFor(() => expect(splash()).not.toBeInTheDocument(), {
      timeout: 8000,
    })
    await expect(navigation()).toBeVisible()
    await userEvent.click(canvas.getByRole("button", { name: "調達" }))
    await expect(canvas.getByRole("region", { name: "調達画面" })).toBeVisible()
    await expect(splash()).not.toBeInTheDocument()
    await userEvent.click(canvas.getByRole("button", { name: "計画" }))
    await expect(canvas.getByRole("region", { name: "計画画面" })).toBeVisible()
    await expect(splash()).not.toBeInTheDocument()
  },
}
export const PreviewPlanning: Story = {
  tags: ["visual", "vrt"],
  args: { workspace: createWorkspace(preview) },
}
export const RegisteredPlanning: Story = {
  tags: ["visual", "vrt"],
  args: { workspace: createWorkspace(registered) },
}
export const Procurement: Story = {
  tags: ["visual", "vrt"],
  args: { initialScreen: "materials" },
}
export const Crafting: Story = {
  tags: ["visual", "vrt"],
  args: { initialScreen: "crafting" },
}
export const PlanningInteraction: Story = {
  tags: ["interaction"],
  render: (args) => <InteractiveWorkspace workspace={args.workspace} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const body = within(canvasElement.ownerDocument.body)
    const back = canvas.queryByRole("button", { name: "製作リストへ戻る" })
    if (back) await userEvent.click(back)
    const searchInput = canvas.getByRole("textbox", { name: "アイテム名" })
    await userEvent.type(searchInput, "コバルト")
    await waitFor(() =>
      expect(
        body.getByRole("option", { name: /コバルトキュイラス/ }),
      ).toBeVisible(),
    )
    await userEvent.click(
      body.getByRole("option", { name: /コバルトキュイラス/ }),
    )
    const quantity = canvas.getByLabelText("希望数量")
    await userEvent.clear(quantity)
    await userEvent.type(quantity, "5")
    await userEvent.click(
      canvas.getByRole("button", { name: "製作リストに追加" }),
    )
    await waitFor(() =>
      expect(
        canvas.getByRole("button", { name: "製作リストから削除" }),
      ).toBeVisible(),
    )
    await userEvent.click(
      within(canvas.getByRole("region", { name: "計画画面" })).getByText(
        "コバルトインゴット",
        { exact: true },
      ),
    )
    await waitFor(() => {
      const collapsedOre = within(
        canvas.getByRole("region", { name: "計画画面" }),
      ).queryByText("コバルト鉱", { exact: true })
      if (collapsedOre) expect(collapsedOre).not.toBeVisible()
    })
    for (const segment of ["調達", "製作"]) {
      await userEvent.click(canvas.getByText(segment, { exact: true }))
      await expect(
        canvas.queryByRole("heading", { name: "製作リスト" }),
      ).not.toBeInTheDocument()
      await expect(
        canvas.queryByRole("region", { name: "必要素材の内訳" }),
      ).not.toBeInTheDocument()
    }
    await userEvent.click(canvas.getByText("計画", { exact: true }))
    await waitFor(() => expect(canvas.getByLabelText("希望数量")).toBeVisible())
    await expect(quantity).toHaveValue("5")
    await expect(searchInput).toHaveValue("コバルト")
    await waitFor(() => {
      const ore = within(
        canvas.getByRole("region", { name: "計画画面" }),
      ).queryByText("コバルト鉱", { exact: true })
      if (ore) expect(ore).not.toBeVisible()
    })
    await userEvent.click(
      within(canvas.getByRole("region", { name: "計画画面" })).getByText(
        "コバルトインゴット",
        { exact: true },
      ),
    )
    await waitFor(() =>
      expect(
        within(canvas.getByRole("region", { name: "計画画面" })).getByText(
          "コバルト鉱",
          { exact: true },
        ),
      ).toBeVisible(),
    )
    await userEvent.click(
      canvas.getByRole("button", { name: "製作リストから削除" }),
    )
    await waitFor(() =>
      expect(
        within(canvas.getByRole("region", { name: "計画画面" })).getByText(
          "製作品が登録されていません",
        ),
      ).toBeVisible(),
    )
  },
}

export const RegisteredProcurement: Story = {
  tags: ["visual", "vrt"],
  args: { workspace: createWorkspace(registered), initialScreen: "materials" },
}

export const ProcurementInteraction: Story = {
  tags: ["interaction"],
  args: { workspace: createWorkspace(registered) },
  render: (args) => <InteractiveWorkspace workspace={args.workspace} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const selectScreen = async (name: string) => {
      await userEvent.click(canvas.getByText(name, { exact: true }))
    }
    const materialQuantity = (name: string) => {
      const table = within(canvas.getByRole("table", { name: "必要素材一覧" }))
      const row = table
        .getByRole("checkbox", { name: `${name}を調達済みにする` })
        .closest('[role="row"]') as HTMLElement
      return within(row).getAllByRole("cell").at(-1)
    }
    await selectScreen("調達")
    await expect(canvas.getByText("調達済み 0 / 2 品目")).toBeVisible()
    await expect(materialQuantity("コバルトインゴット")).toHaveTextContent("15")
    await expect(materialQuantity("コバルト鉱")).toHaveTextContent("16")
    await userEvent.click(
      canvas.getByRole("checkbox", { name: "コバルト鉱を調達済みにする" }),
    )
    await expect(canvas.getByText("調達済み 1 / 2 品目")).toBeVisible()
    const searchInput = canvas.getByRole("textbox", { name: "素材名検索" })
    await userEvent.type(searchInput, "コバルト鉱")
    await userEvent.click(canvas.getByRole("button", { name: "必要数量" }))
    await selectScreen("製作")
    await selectScreen("調達")
    await expect(searchInput).toHaveValue("コバルト鉱")
    await expect(
      canvas.getByRole("button", { name: "必要数量" }),
    ).toHaveAttribute("aria-description", "優先順位 2、昇順")
    await expect(
      canvas.getByRole("checkbox", { name: "コバルト鉱を調達済みにする" }),
    ).toBeChecked()
    await selectScreen("計画")
    const input = canvas.getByLabelText("希望数量")
    await userEvent.clear(input)
    await userEvent.type(input, "6")
    await selectScreen("調達")
    await expect(searchInput).toHaveValue("コバルト鉱")
    await expect(canvas.getByText("調達済み 0 / 2 品目")).toBeVisible()
    await expect(
      canvas.getByText("調達済みチェックをリセットしました"),
    ).toBeVisible()
    await expect(materialQuantity("コバルト鉱")).toHaveTextContent("18")
    await expect(
      canvas.getByRole("checkbox", { name: "コバルト鉱を調達済みにする" }),
    ).not.toBeChecked()
    await userEvent.click(
      canvas.getByRole("checkbox", { name: "コバルト鉱を調達済みにする" }),
    )
    await expect(
      canvas.queryByText("調達済みチェックをリセットしました"),
    ).not.toBeInTheDocument()
    await selectScreen("計画")
    await userEvent.click(
      canvas.getByRole("button", { name: "製作リストから削除" }),
    )
    await selectScreen("調達")
    await expect(
      within(canvas.getByRole("table")).getByText("製作品が登録されていません"),
    ).toBeVisible()
    await expect(searchInput).toBeDisabled()
  },
}

export const UnregisteredPreviewProcurement: Story = {
  tags: ["interaction"],
  args: { workspace: createWorkspace(preview) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByText("調達", { exact: true }))
    await expect(
      within(canvas.getByRole("table")).getByText("製作品が登録されていません"),
    ).toBeVisible()
    await expect(canvas.getByText("調達済み 0 / 0 品目")).toBeVisible()
  },
}

export const ProcurementCalculationError: Story = {
  tags: ["interaction"],
  args: {
    workspace: {
      ...createWorkspace(registered),
      plans: [],
      calculationError: "計算に失敗しました",
      error: "計算に失敗しました",
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    // Aggregate failure must not hide the selected product's valid BOM.
    await expect(canvas.getByLabelText("希望数量")).toHaveValue("5")
    const bom = within(canvas.getByRole("region", { name: "必要素材の内訳" }))
    await expect(bom.getByText("コバルトインゴット")).toBeVisible()
    await expect(bom.getByText("× 15")).toBeVisible()
    await userEvent.click(canvas.getByText("調達", { exact: true }))
    await expect(
      within(canvas.getByRole("table")).getByRole("alert"),
    ).toHaveTextContent("登録済み製作計画のBOMを計算できません")
    await expect(canvas.getByText("調達済み - / - 品目")).toBeVisible()
    await expect(
      canvas.getByRole("textbox", { name: "素材名検索" }),
    ).toBeDisabled()
  },
}

export const RegisteredCrafting: Story = {
  tags: ["visual", "vrt"],
  args: { workspace: createWorkspace(registered), initialScreen: "crafting" },
}

export const CraftingInteraction: Story = {
  tags: ["interaction"],
  args: { workspace: createWorkspace(registered) },
  render: (args) => <InteractiveWorkspace workspace={args.workspace} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const selectScreen = async (name: string) => {
      await userEvent.click(canvas.getByText(name, { exact: true }))
    }
    const craftingTable = () =>
      within(canvas.getByRole("table", { name: "製作対象一覧" }))
    const partLabel = "コバルトインゴット（鍛冶師・Lv. 42）を製作済みにする"
    const partRow = () =>
      within(
        craftingTable()
          .getByRole("checkbox", { name: partLabel })
          .closest('[role="row"]') as HTMLElement,
      )
    await selectScreen("製作")
    await expect(canvas.getByText("製作済み 0 / 2 品目")).toBeVisible()
    await expect(partRow().getAllByRole("cell").at(-2)).toHaveTextContent("8")
    await expect(partRow().getAllByRole("cell").at(-1)).toHaveTextContent("16")
    await userEvent.click(
      craftingTable().getByRole("checkbox", { name: partLabel }),
    )
    const searchInput = canvas.getByRole("textbox", { name: "製作対象検索" })
    await userEvent.type(searchInput, "コバルトインゴット")
    await userEvent.click(
      craftingTable().getByRole("button", { name: "製作回数" }),
    )
    await selectScreen("調達")
    await expect(canvas.getByText("調達済み 0 / 2 品目")).toBeVisible()
    await userEvent.click(
      canvas.getByRole("checkbox", { name: "コバルト鉱を調達済みにする" }),
    )
    await selectScreen("製作")
    await expect(searchInput).toHaveValue("コバルトインゴット")
    await expect(
      craftingTable().getByRole("button", { name: "製作回数" }),
    ).toHaveAttribute("aria-description", "優先順位 2、昇順")
    await expect(
      craftingTable().getByRole("checkbox", { name: partLabel }),
    ).toBeChecked()
    await selectScreen("計画")
    const quantity = canvas.getByLabelText("希望数量")
    await userEvent.clear(quantity)
    await userEvent.type(quantity, "6")
    await selectScreen("製作")
    await expect(canvas.getByText("製作済み 0 / 2 品目")).toBeVisible()
    await expect(
      canvas.getByText("製作済みチェックをリセットしました"),
    ).toBeVisible()
    await expect(searchInput).toHaveValue("コバルトインゴット")
    await expect(partRow().getAllByRole("cell").at(-2)).toHaveTextContent("9")
    await expect(partRow().getAllByRole("cell").at(-1)).toHaveTextContent("18")
    await expect(
      craftingTable().getByRole("checkbox", { name: partLabel }),
    ).not.toBeChecked()
    await userEvent.click(
      craftingTable().getByRole("checkbox", { name: partLabel }),
    )
    await expect(
      canvas.queryByText("製作済みチェックをリセットしました"),
    ).not.toBeInTheDocument()
    await selectScreen("調達")
    await expect(canvas.getByText("調達済み 0 / 2 品目")).toBeVisible()
    await selectScreen("計画")
    await userEvent.click(
      canvas.getByRole("button", { name: "製作リストから削除" }),
    )
    await selectScreen("製作")
    await expect(
      craftingTable().getByText("製作品が登録されていません"),
    ).toBeVisible()
    await expect(searchInput).toBeDisabled()
  },
}

export const UnregisteredPreviewCrafting: Story = {
  tags: ["interaction"],
  args: { workspace: createWorkspace(preview), initialScreen: "crafting" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(
      within(canvas.getByRole("table", { name: "製作対象一覧" })).getByText(
        "製作品が登録されていません",
      ),
    ).toBeVisible()
    await expect(canvas.getByText("製作済み 0 / 0 品目")).toBeVisible()
  },
}

export const CraftingCalculationError: Story = {
  tags: ["interaction"],
  args: {
    workspace: {
      ...createWorkspace(registered),
      plans: [],
      calculationError: "計算に失敗しました",
      error: "計算に失敗しました",
    },
    initialScreen: "crafting",
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(
      within(canvas.getByRole("table", { name: "製作対象一覧" })).getByRole(
        "alert",
      ),
    ).toHaveTextContent("登録済み製作計画のBOMを計算できません")
    await expect(canvas.getByText("製作済み - / - 品目")).toBeVisible()
    await expect(
      canvas.getByRole("textbox", { name: "製作対象検索" }),
    ).toBeDisabled()
  },
}

// Boundary stories share the same contract-valid catalog as dev:mock.
const boundaryRecipes = [...boundaryProducts, ...boundaryBulkParts].map(
  validateRecipe,
)
const boundaryRecipeMap = Object.fromEntries(
  boundaryRecipes.map((value) => [value.recipeId, value]),
)
const boundaryRegistered = boundaryProducts.map((value) => ({
  recipeId: value.recipeId,
  quantity: 999,
  selectedRecipeIds: {},
}))
const boundarySearch: CraftSearch = async (name) => searchMockCatalog(name)

function createBoundaryWorkspace(
  includeManyProducts = false,
  selected = 0,
): PlanningWorkspace {
  const products = includeManyProducts
    ? [
        ...boundaryRegistered,
        ...boundaryBulkParts.map((value) => ({
          recipeId: value.recipeId,
          quantity: 999,
          selectedRecipeIds: {},
        })),
      ]
    : boundaryRegistered
  const state: PlanningState = {
    ...emptyPlanningState(),
    registered: products,
    editor: {
      mode: "registered",
      recipeId: boundaryRegistered[selected].recipeId,
    },
  }
  return {
    ...createWorkspace(emptyPlanningState()),
    state,
    recipes: boundaryRecipeMap,
    plans: products.map((value) =>
      calculatePlan({
        recipe: boundaryRecipeMap[value.recipeId],
        requiredQuantity: value.quantity,
        selectedRecipeIds: value.selectedRecipeIds,
      }),
    ),
  }
}

const boundaryWorkspace = createBoundaryWorkspace()
const boundaryArgs = { workspace: boundaryWorkspace, search: boundarySearch }
export const BoundaryPlanningLongName: Story = {
  tags: ["visual", "vrt"],
  args: boundaryArgs,
}
export const BoundaryPlanningManyProducts: Story = {
  tags: ["visual", "vrt"],
  args: { ...boundaryArgs, workspace: createBoundaryWorkspace(true, 1) },
}
export const BoundaryPlanningDeepBom: Story = {
  tags: ["visual", "vrt"],
  args: { ...boundaryArgs, workspace: createBoundaryWorkspace(false, 2) },
}
export const BoundaryProcurement: Story = {
  tags: ["visual", "vrt"],
  args: { ...boundaryArgs, initialScreen: "materials" },
}
export const BoundaryCrafting: Story = {
  tags: ["visual", "vrt"],
  args: { ...boundaryArgs, initialScreen: "crafting" },
}

export const BoundaryListsInteraction: Story = {
  tags: ["interaction"],
  args: { ...boundaryArgs, initialScreen: "materials" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const materials = aggregateMaterials(boundaryWorkspace.plans)
    const crafting = aggregateCrafting(
      boundaryWorkspace.plans,
      boundaryWorkspace.recipes,
    )
    const materialTable = within(
      canvas.getByRole("table", { name: "必要素材一覧" }),
    )
    await expect(materialTable.getAllByRole("row")).toHaveLength(
      materials.length + 1,
    )
    await userEvent.click(canvas.getByRole("textbox", { name: "素材名検索" }))
    await userEvent.paste("境界大量末端素材 80")
    await expect(materialTable.getAllByRole("row")).toHaveLength(2)
    await expect(materialTable.getByText("332,334,333")).toBeVisible()
    await userEvent.click(canvas.getByText("製作", { exact: true }))
    const craftTable = within(
      canvas.getByRole("table", { name: "製作対象一覧" }),
    )
    await expect(craftTable.getAllByRole("row")).toHaveLength(
      crafting.length + 1,
    )
    for (const [index, label] of [
      "アイテム名",
      "ジョブ",
      "Lv.",
      "製作回数",
      "完成数量",
    ].entries()) {
      const button = craftTable.getByRole("button", { name: label })
      await userEvent.click(button)
      await expect(button).toHaveAttribute(
        "aria-description",
        `優先順位 ${index + 2}、昇順`,
      )
    }
    await userEvent.click(canvas.getByRole("textbox", { name: "製作対象検索" }))
    await userEvent.paste("境界深層BOM")
    await expect(craftTable.getAllByRole("row")).toHaveLength(2)
    await expect(craftTable.getByText("11", { exact: true })).toBeVisible()
    await userEvent.click(canvas.getByText("調達", { exact: true }))
    await expect(
      canvas.getByRole("textbox", { name: "素材名検索" }),
    ).toHaveValue("境界大量末端素材 80")
  },
}

export const BoundaryPlanningScrollInteraction: Story = {
  tags: ["interaction"],
  args: BoundaryPlanningManyProducts.args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const win = canvasElement.ownerDocument.defaultView
    if (!win?.matchMedia("(min-height: 30em)").matches) return
    const compact = win.matchMedia("(width < 48em)").matches
    const bom = canvas.getByRole("region", { name: "必要素材の内訳" })
    const input = canvas.getByLabelText("希望数量")
    const top = input.getBoundingClientRect().top
    const checkGutter = (viewport: HTMLElement) => {
      const padding = Number.parseFloat(
        win.getComputedStyle(viewport).paddingInlineEnd,
      )
      expect(padding).toBeGreaterThan(12)
    }
    checkGutter(bom)
    const page = canvasElement.ownerDocument.documentElement
    await expect(bom.scrollHeight).toBeGreaterThan(bom.clientHeight)
    bom.scrollTop = 120
    await expect(bom.scrollTop).toBeGreaterThan(0)
    await expect(input.getBoundingClientRect().top).toBe(top)
    await expect(page.scrollHeight).toBeLessThanOrEqual(page.clientHeight + 1)
    if (compact)
      await userEvent.click(
        canvas.getByRole("button", { name: "製作リストへ戻る" }),
      )
    const list = canvas.getByRole("region", {
      name: "製作リストのスクロール領域",
    })
    const title = canvas.getByRole("heading", { name: "製作リスト" })
    const titleTop = title.getBoundingClientRect().top
    checkGutter(list)
    await expect(list.scrollHeight).toBeGreaterThan(list.clientHeight)
    list.scrollTop = 120
    await expect(list.scrollTop).toBeGreaterThan(0)
    await expect(title.getBoundingClientRect().top).toBe(titleTop)
    await expect(page.scrollHeight).toBeLessThanOrEqual(page.clientHeight + 1)
    if (compact) {
      const button = Array.from(
        list.querySelectorAll<HTMLButtonElement>("button[data-recipe-id]"),
      ).find((row) => {
        const rect = row.getBoundingClientRect()
        const bounds = list.getBoundingClientRect()
        return rect.top >= bounds.top && rect.bottom <= bounds.bottom
      })
      if (!button) throw new Error("No visible product row")
      await userEvent.click(button)
      await userEvent.click(
        canvas.getByRole("button", { name: "製作リストへ戻る" }),
      )
      await expect(Math.abs(list.scrollTop - 120)).toBeLessThanOrEqual(1)
    }
  },
}

export const BoundaryTableScrollInteraction: Story = {
  tags: ["interaction"],
  args: BoundaryProcurement.args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const win = canvasElement.ownerDocument.defaultView
    if (!win?.matchMedia("(min-height: 30em)").matches) return
    const page = canvasElement.ownerDocument.documentElement
    for (const [screen, region, tableName, searchName] of [
      ["調達", "必要素材のスクロール領域", "必要素材一覧", "素材名検索"],
      ["製作", "製作対象のスクロール領域", "製作対象一覧", "製作対象検索"],
    ]) {
      if (screen === "製作")
        await userEvent.click(canvas.getByText(screen, { exact: true }))
      const viewport = canvas.getByRole("region", { name: region })
      const table = within(canvas.getByRole("table", { name: tableName }))
      const header = table.getAllByRole("row")[0]
      const search = canvas.getByRole("textbox", { name: searchName })
      const top = header.getBoundingClientRect().top
      const searchTop = search.getBoundingClientRect().top
      const height = viewport.clientHeight
      await expect(height).toBeGreaterThan(0)
      await expect(viewport.scrollHeight).toBeGreaterThan(height)
      viewport.scrollTop = 120
      await expect(viewport.scrollTop).toBeGreaterThan(0)
      await expect(header.getBoundingClientRect().top).toBe(top)
      await expect(search.getBoundingClientRect().top).toBe(searchTop)
      await userEvent.type(search, "存在しない名称")
      await expect(viewport.clientHeight).toBe(height)
      await expect(page.scrollHeight).toBeLessThanOrEqual(page.clientHeight + 1)
      await userEvent.clear(search)
      viewport.scrollTop = 120
    }
    await userEvent.click(canvas.getByText("調達", { exact: true }))
    await expect(
      canvas.getByRole("region", { name: "必要素材のスクロール領域" })
        .scrollTop,
    ).toBeGreaterThan(0)
  },
}

export const WorkflowNavigationInteraction: Story = {
  tags: ["interaction"],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const nav = within(canvas.getByRole("navigation", { name: "画面を選択" }))
    for (const label of ["計画", "調達", "製作"]) {
      await expect(nav.getByRole("button", { name: label })).toHaveTextContent(
        label,
      )
      await expect(
        nav.getByRole("button", { name: label }).textContent?.trim(),
      ).toBe(label)
      await expect(
        nav.getByRole("button", { name: label }).querySelector("svg"),
      ).toBeInTheDocument()
      await expect(nav.getByRole("button", { name: label })).toBeEnabled()
    }
    for (const label of ["製作", "計画", "調達", "製作"]) {
      const button = nav.getByRole("button", { name: label })
      await userEvent.click(button)
      await expect(button).toHaveAttribute("aria-current", "step")
      await expect(
        canvas.getByRole("region", { name: `${label}画面` }),
      ).toBeVisible()
      await expect(
        nav
          .getAllByRole("button")
          .filter((value) => value.getAttribute("aria-current") === "step"),
      ).toHaveLength(1)
      await expect(
        nav.getByRole("button", { name: "計画" }).textContent?.trim(),
      ).toBe("計画")
    }
  },
}

export const RegisteredRecipeChangeInteraction: Story = {
  tags: ["interaction"],
  args: { workspace: createWorkspace(registered) },
  render: (args) => <InteractiveWorkspace workspace={args.workspace} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const body = within(canvasElement.ownerDocument.body)
    const selectScreen = async (name: string) => {
      await userEvent.click(canvas.getByText(name, { exact: true }))
    }
    const bom = () =>
      within(canvas.getByRole("region", { name: "必要素材の内訳" }))
    await userEvent.click(
      bom().getByRole("button", {
        name: /コバルトインゴットの製作レシピ/,
      }),
    )
    await userEvent.click(
      await body.findByRole("menuitem", { name: "甲冑師 · Lv. 42" }),
    )
    await expect(
      bom().getByRole("button", {
        name: /コバルトインゴットの製作レシピ: 甲冑師/,
      }),
    ).toBeVisible()
    await expect(bom().getByText("× 24")).toBeVisible()
    await selectScreen("調達")
    const procurement = within(
      canvas.getByRole("table", { name: "必要素材一覧" }),
    )
    const ore = procurement
      .getByRole("checkbox", { name: "コバルト鉱を調達済みにする" })
      .closest<HTMLElement>('[role="row"]')
    if (!ore) throw new Error("Missing material row")
    await expect(within(ore).getAllByRole("cell")[3]).toHaveTextContent("24")
    await selectScreen("製作")
    const crafting = within(
      canvas.getByRole("table", { name: "製作対象一覧" }),
    )
    const selected = crafting.getByRole("checkbox", {
      name: "コバルトインゴット（甲冑師・Lv. 42）を製作済みにする",
    })
    await expect(selected).toBeVisible()
    await expect(
      crafting.queryByRole("checkbox", {
        name: "コバルトインゴット（鍛冶師・Lv. 42）を製作済みにする",
      }),
    ).not.toBeInTheDocument()
    await userEvent.click(selected)
    await expect(selected).toBeChecked()
    await selectScreen("計画")
    await expect(bom().getByText("× 24")).toBeVisible()
    await expect(canvas.getByLabelText("希望数量")).toHaveValue("5")
  },
}

export const AttributionFooterInteraction: Story = {
  tags: ["interaction"],
  args: { workspace: createWorkspace(registered) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const page = canvasElement.ownerDocument.documentElement

    for (const screen of ["計画", "調達", "製作", "計画"]) {
      await userEvent.click(canvas.getByRole("button", { name: screen }))
      const footer = canvas.getByRole("contentinfo")
      const attribution = within(footer)
      const copyright = attribution.getByText("© SQUARE ENIX", { exact: true })
      await expect(copyright).toBeVisible()
      await expect(
        attribution.getByText("非公式ファンサイト", { exact: true }),
      ).toBeVisible()
      const terms = attribution.getByRole("link", { name: "著作物利用条件" })
      const source = attribution.getByRole("link", { name: "データ取得元" })
      await expect(terms).toHaveAttribute(
        "href",
        "https://support.jp.square-enix.com/rule.php?id=5381&la=0&tag=authc",
      )
      await expect(source).toHaveAttribute(
        "href",
        "https://jp.finalfantasyxiv.com/lodestone/playguide/db/",
      )
      for (const link of [terms, source]) {
        const style = getComputedStyle(link)
        await expect(style.color).toBe(getComputedStyle(copyright).color)
        await expect(style.textDecorationLine).toContain("underline")
      }
      const bounds = footer.getBoundingClientRect()
      const main = canvas.getByRole("main").getBoundingClientRect()
      await expect(bounds.top).toBeGreaterThanOrEqual(main.bottom - 1)
      await expect(bounds.bottom).toBeLessThanOrEqual(page.clientHeight + 1)
      await expect(page.scrollHeight).toBeLessThanOrEqual(page.clientHeight + 1)
      await expect(page.scrollWidth).toBeLessThanOrEqual(page.clientWidth + 1)
    }
  },
}
