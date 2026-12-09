import { useState, type ComponentType } from "react"
import { Stack } from "@mantine/core"
import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { expect, fn, userEvent, waitFor, within } from "storybook/test"
import { calculatePlan } from "@/domain/bom/calculate"
import type { Recipe } from "@/domain/bom/model"
import {
  CraftDetailPanel,
  type CraftDetailPanelProps,
} from "./CraftDetailPanel"

const recipe: Recipe = {
  recipeId: "1",
  itemId: "1",
  itemName: "コバルトインゴット",
  job: "鍛冶師",
  craftLevel: 42,
  pieces: 3,
  materials: [
    {
      itemId: "2",
      itemName: "素材A",
      quantity: 2,
      usage: "material",
      isCraftable: false,
      isCrystal: false,
      recipes: [],
    },
  ],
}
const product = {
  recipeId: recipe.recipeId,
  quantity: 10,
  selectedRecipeIds: {},
}
const plan = calculatePlan({ recipe, requiredQuantity: product.quantity })

function InteractivePanel(args: CraftDetailPanelProps) {
  const [quantity, setQuantity] = useState(args.product?.quantity ?? 1)
  return (
    <CraftDetailPanel
      {...args}
      product={args.product ? { ...args.product, quantity } : undefined}
      plan={
        args.recipe && args.product
          ? calculatePlan({ recipe: args.recipe, requiredQuantity: quantity })
          : null
      }
      onQuantityChange={(value) => {
        if (args.onQuantityChange(value) === false) return false
        setQuantity(value)
        return true
      }}
    />
  )
}

const meta = {
  title: "Features/CraftPlanning/CraftDetailPanel",
  component: CraftDetailPanel,
  decorators: [
    (Story) => (
      <Stack maw={560} style={{ flex: 1, minHeight: 0 }}>
        <Story />
      </Stack>
    ),
  ],
  args: {
    mode: "preview",
    product,
    recipe,
    plan,
    onQuantityChange: fn(() => true),
    onRecipeChange: fn(),
    onAdd: fn(),
    onRemove: fn(),
  },
} satisfies Meta<typeof CraftDetailPanel>
export default meta
type Story = StoryObj<typeof meta>

export const Unselected: Story = {
  tags: ["visual", "vrt"],
  args: { mode: "none", product: undefined, recipe: undefined, plan: null },
}
export const Preview: Story = { tags: ["visual", "vrt"] }
export const Registered: Story = {
  tags: ["visual", "vrt"],
  args: { mode: "registered" },
}
export const LongName: Story = {
  tags: ["visual", "vrt"],
  args: {
    recipe: {
      ...recipe,
      itemName: "ディープゴールド・ディフェンダーチェストピース",
    },
  },
}
export const BreakdownExpanded: Story = {
  tags: ["visual", "vrt"],
  args: { initialBreakdownExpanded: true },
}
export const QuantityInteraction: Story = {
  tags: ["interaction"],
  render: (args) => <InteractivePanel {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const input = canvas.getByLabelText("希望数量")
    const trigger = canvas.getByRole("button", { name: "計算内訳" })
    const inputRect = input.getBoundingClientRect()
    const triggerRect = trigger.getBoundingClientRect()
    await expect(
      Math.abs(
        inputRect.top +
          inputRect.height / 2 -
          (triggerRect.top + triggerRect.height / 2),
      ),
    ).toBeLessThanOrEqual(1)
    await expect(triggerRect.right).toBeLessThanOrEqual(inputRect.left)
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await userEvent.click(canvas.getByRole("button", { name: "計算内訳" }))
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    await waitFor(() =>
      expect(canvas.getByText("2個", { exact: true })).toBeVisible(),
    )
    await userEvent.clear(input)
    await userEvent.type(input, "12")
    await waitFor(() =>
      expect(canvas.getByText("0個", { exact: true })).toBeVisible(),
    )
    await waitFor(() =>
      expect(canvas.getByText("× 8", { exact: true })).toBeVisible(),
    )
    await userEvent.clear(input)
    await userEvent.tab()
    await expect(input).toHaveValue("12")
    await userEvent.click(trigger)
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await waitFor(() =>
      expect(canvas.getByText("0個", { exact: true })).not.toBeVisible(),
    )
  },
}
export const UnselectedInteraction: Story = {
  tags: ["interaction"],
  args: Unselected.args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(
      canvas.getByRole("button", { name: "製作リストに追加" }),
    ).toBeDisabled()
    await expect(canvas.queryByLabelText("希望数量")).not.toBeInTheDocument()
  },
}
export const AddInteraction: Story = {
  tags: ["interaction"],
  play: async ({ canvasElement, args }) => {
    await userEvent.click(
      within(canvasElement).getByRole("button", { name: "製作リストに追加" }),
    )
    await expect(args.onAdd).toHaveBeenCalledTimes(1)
  },
}
export const RemoveInteraction: Story = {
  tags: ["interaction"],
  args: { mode: "registered" },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(
      within(canvasElement).getByRole("button", { name: "製作リストから削除" }),
    )
    await expect(args.onRemove).toHaveBeenCalledTimes(1)
  },
}

const longBomRecipe: Recipe = {
  ...recipe,
  materials: Array.from({ length: 40 }, (_, index) => ({
    ...recipe.materials[0],
    itemId: `material-${index}`,
    itemName: `素材 ${index + 1}`,
  })),
}
const longBomArgs = {
  recipe: longBomRecipe,
  plan: calculatePlan({
    recipe: longBomRecipe,
    requiredQuantity: product.quantity,
  }),
}
const BoundedPanel = (Story: ComponentType) => (
  <Stack h={440} maw={560}>
    <Story />
  </Stack>
)

export const LongBom: Story = {
  tags: ["visual", "vrt"],
  args: longBomArgs,
  decorators: [BoundedPanel],
}
export const LongBomExpanded: Story = {
  ...LongBom,
  tags: ["visual", "vrt"],
  args: { ...longBomArgs, initialBreakdownExpanded: true },
}
export const BomScrollInteraction: Story = {
  tags: ["interaction"],
  args: longBomArgs,
  decorators: [BoundedPanel],
  render: (args) => <InteractivePanel {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const viewport = canvas.getByRole("region", { name: "必要素材の内訳" })
    const input = canvas.getByLabelText("希望数量")
    const trigger = canvas.getByRole("button", { name: "計算内訳" })
    // Compact and short windows deliberately use document scrolling.
    if (
      !canvasElement.ownerDocument.defaultView?.matchMedia(
        "(min-width: 48em) and (min-height: 30em)",
      ).matches
    )
      return
    await expect(viewport.scrollHeight).toBeGreaterThan(viewport.clientHeight)
    const inputTop = input.getBoundingClientRect().top
    const triggerTop = trigger.getBoundingClientRect().top
    viewport.scrollTop = 120
    await waitFor(() => expect(viewport.scrollTop).toBeGreaterThan(0))
    await expect(input.getBoundingClientRect().top).toBe(inputTop)
    await expect(trigger.getBoundingClientRect().top).toBe(triggerTop)
    const collapsedHeight = viewport.clientHeight
    await userEvent.click(trigger)
    await waitFor(() =>
      expect(viewport.clientHeight).toBeLessThan(collapsedHeight),
    )
    await expect(viewport.scrollTop).toBeGreaterThan(0)
    await userEvent.clear(input)
    await userEvent.type(input, "12")
    await waitFor(() =>
      expect(canvas.getByText("0個", { exact: true })).toBeVisible(),
    )
    await expect(viewport.scrollTop).toBeGreaterThan(0)
    await userEvent.click(trigger)
    await waitFor(() => expect(viewport.clientHeight).toBe(collapsedHeight))
  },
}

const requestCandidate = {
  recipeId: recipe.recipeId,
  name: recipe.itemName ?? "",
  job: recipe.job,
  craftLevel: 42,
}
export const DetailLoading: Story = {
  tags: ["visual", "vrt"],
  args: {
    request: { candidate: requestCandidate, status: "loading" },
    product: undefined,
    recipe: undefined,
    plan: null,
  },
}
export const DetailFetchError: Story = {
  tags: ["visual", "vrt"],
  args: {
    request: { candidate: requestCandidate, status: "fetchError" },
    product: undefined,
    recipe: undefined,
    plan: null,
  },
}
export const DetailCalculationError: Story = {
  tags: ["visual", "vrt"],
  args: {
    request: { candidate: requestCandidate, status: "calculationError" },
    product: undefined,
    recipe: undefined,
    plan: null,
  },
}
export const EditCalculationError: Story = {
  tags: ["visual", "vrt"],
  args: {
    mode: "registered",
    error: "必要素材の計算に失敗しました。変更は反映されていません。",
  },
}
export const RejectedQuantityInteraction: Story = {
  tags: ["interaction"],
  args: { onQuantityChange: fn(() => false) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const input = canvas.getByLabelText("希望数量")
    await userEvent.clear(input)
    await userEvent.type(input, "9")
    await expect(input).toHaveValue("10")
    await waitFor(() =>
      expect(canvas.getByText("× 8", { exact: true })).toBeVisible(),
    )
  },
}

const leaf = (
  itemId: string,
  itemName: string,
  quantity = 1,
): Recipe["materials"][number] => ({
  itemId,
  itemName,
  quantity,
  usage: "material",
  isCraftable: false,
  isCrystal: false,
  recipes: [],
})
const intermediate = (
  itemId: string,
  itemName: string,
  recipes: Recipe[],
  quantity = 1,
): Recipe["materials"][number] => ({
  ...leaf(itemId, itemName, quantity),
  isCraftable: true,
  recipes,
})
const partRecipes: Recipe[] = [
  {
    recipeId: "part-a",
    itemId: "part",
    job: "鍛冶師",
    craftLevel: 42,
    pieces: 2,
    materials: [leaf("ore", "コバルト鉱", 3)],
  },
  {
    recipeId: "part-b",
    itemId: "part",
    job: "甲冑師",
    craftLevel: 42,
    pieces: 1,
    materials: [leaf("iron", "鉄鉱", 4)],
  },
]
const part = intermediate("part", "コバルトインゴット", partRecipes)
const plateRecipe: Recipe = {
  recipeId: "plate",
  itemId: "plate",
  job: "甲冑師",
  craftLevel: 43,
  pieces: 1,
  materials: [part],
}
const nestedRecipe: Recipe = {
  ...recipe,
  materials: [
    part,
    intermediate("plate", "コバルトプレート", [plateRecipe]),
    leaf("long", "非常に長い名称を持つ製作用の素材アイテム", 12345),
  ],
}
const nestedArgs = {
  recipe: nestedRecipe,
  plan: calculatePlan({
    recipe: nestedRecipe,
    requiredQuantity: product.quantity,
  }),
}

function InteractiveBom(args: CraftDetailPanelProps) {
  const [current, setCurrent] = useState(args.product ?? product)
  return (
    <CraftDetailPanel
      {...args}
      product={current}
      plan={calculatePlan({
        recipe: args.recipe ?? nestedRecipe,
        requiredQuantity: current.quantity,
        selectedRecipeIds: current.selectedRecipeIds,
      })}
      onQuantityChange={(quantity) => {
        setCurrent((previous) => ({ ...previous, quantity }))
        return true
      }}
      onRecipeChange={(itemId, recipeId) =>
        setCurrent((previous) => ({
          ...previous,
          selectedRecipeIds: {
            ...previous.selectedRecipeIds,
            [itemId]: recipeId,
          },
        }))
      }
    />
  )
}
export const NestedBom: Story = { tags: ["visual", "vrt"], args: nestedArgs }
export const CollapsedBom: Story = {
  ...NestedBom,
  tags: ["visual", "vrt"],
  args: { ...nestedArgs, initiallyCollapsedBomPaths: ["/part:0"] },
}
export const RecipeMenuOpen: Story = {
  ...NestedBom,
  tags: ["visual", "vrt", "vrt-menu"],
  args: { ...nestedArgs, initiallyOpenRecipeMenuPath: "/part:0" },
}
export const SharedRecipeInteraction: Story = {
  tags: ["interaction"],
  args: nestedArgs,
  render: (args) => <InteractiveBom {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.click(
      canvas.getAllByText("コバルトインゴット", { exact: true })[1],
    )
    await waitFor(() =>
      expect(
        canvas
          .getAllByText("コバルト鉱", { exact: true })
          .filter((element) => element.getClientRects().length > 0),
      ).toHaveLength(1),
    )
    await userEvent.click(
      canvas.getAllByRole("button", {
        name: /コバルトインゴットの製作レシピ/,
      })[0],
    )
    await waitFor(() =>
      expect(
        body.getByRole("menuitem", { name: "甲冑師 · Lv. 42" }),
      ).toBeVisible(),
    )
    await userEvent.click(
      body.getByRole("menuitem", { name: "甲冑師 · Lv. 42" }),
    )
    await expect(
      canvas.getAllByRole("button", {
        name: /コバルトインゴットの製作レシピ: 甲冑師/,
      }),
    ).toHaveLength(2)
    await waitFor(() =>
      expect(
        canvas
          .getAllByText("鉄鉱", { exact: true })
          .filter((element) => element.getClientRects().length > 0),
      ).toHaveLength(1),
    )
    const input = canvas.getByLabelText("希望数量")
    await userEvent.clear(input)
    await userEvent.type(input, "12")
    await waitFor(() =>
      expect(
        canvas
          .getAllByText("鉄鉱", { exact: true })
          .filter((element) => element.getClientRects().length > 0),
      ).toHaveLength(1),
    )
    await userEvent.click(
      canvas.getAllByText("コバルトインゴット", { exact: true })[1],
    )
    await waitFor(() =>
      expect(
        canvas
          .getAllByText("鉄鉱", { exact: true })
          .filter((element) => element.getClientRects().length > 0),
      ).toHaveLength(2),
    )
  },
}
