import { Stack } from "@mantine/core"
import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { expect, fn, userEvent, within } from "storybook/test"
import { CraftListPanel } from "./CraftListPanel"

const recipes = {
  first: {
    recipeId: "first",
    itemId: "ingot",
    itemName: "コバルトインゴット",
    job: "鍛冶師",
    craftLevel: 42,
    pieces: 1,
    materials: [],
  },
  second: {
    recipeId: "second",
    itemId: "ingot",
    itemName: "コバルトインゴット",
    job: "甲冑師",
    craftLevel: 42,
    pieces: 1,
    materials: [],
  },
  third: {
    recipeId: "third",
    itemId: "armor",
    itemName: "ディープゴールド・ディフェンダーチェストピース",
    job: "甲冑師",
    craftLevel: 72,
    pieces: 1,
    materials: [],
  },
}
const products = [
  { recipeId: "first", quantity: 5, selectedRecipeIds: {} },
  { recipeId: "second", quantity: 999, selectedRecipeIds: {} },
  { recipeId: "third", quantity: 1, selectedRecipeIds: {} },
]
const meta = {
  title: "Features/CraftPlanning/CraftListPanel",
  component: CraftListPanel,
  decorators: [
    (Story) => (
      <Stack maw={340} h={320}>
        <Story />
      </Stack>
    ),
  ],
  args: {
    recipes,
    products,
    selectedRecipeId: "first",
    onSelect: fn(),
    onClear: fn(),
  },
} satisfies Meta<typeof CraftListPanel>
export default meta
type Story = StoryObj<typeof meta>

export const Selected: Story = { tags: ["visual", "vrt"] }
export const Unselected: Story = {
  tags: ["visual", "vrt"],
  args: { selectedRecipeId: undefined },
}
export const Empty: Story = {
  tags: ["visual", "vrt"],
  args: { products: [], selectedRecipeId: undefined },
}
export const InteractionSelect: Story = {
  tags: ["interaction"],
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole("button", { name: /甲冑師.*999/ }))
    await expect(args.onSelect).toHaveBeenCalledWith("second")
    await userEvent.click(canvas.getByRole("button", { name: "すべて削除" }))
    await expect(args.onClear).toHaveBeenCalledTimes(1)
    await expect(canvas.queryByRole("dialog")).not.toBeInTheDocument()
  },
}

export const EmptyInteraction: Story = {
  tags: ["interaction"],
  args: { products: [], selectedRecipeId: undefined },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(
      canvas.getByRole("button", { name: "すべて削除" }),
    ).toBeDisabled()
    await expect(canvas.getByText("製作品が登録されていません")).toBeVisible()
  },
}

const manyProducts = Array.from({ length: 80 }, (_, index) => ({
  recipeId: `recipe-${index}`,
  quantity: index + 1,
  selectedRecipeIds: {},
}))
const manyRecipes = Object.fromEntries(
  manyProducts.map((product, index) => [
    product.recipeId,
    {
      ...recipes.first,
      recipeId: product.recipeId,
      itemName: `製作品 ${index + 1}`,
    },
  ]),
)
export const ManyProducts: Story = {
  tags: ["visual", "vrt"],
  args: {
    products: manyProducts,
    recipes: manyRecipes,
    selectedRecipeId: "recipe-0",
  },
}
export const ManyProductsInteraction: Story = {
  tags: ["interaction"],
  args: ManyProducts.args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getAllByRole("button")).toHaveLength(81)
    await expect(
      canvas.getByRole("button", { name: "すべて削除" }),
    ).toBeEnabled()
    const viewport = canvas.getByRole("region", {
      name: "製作リストのスクロール領域",
    })
    const heading = canvas.getByRole("heading", { name: "製作リスト" })
    const headingTop = heading.getBoundingClientRect().top
    await expect(viewport.scrollHeight).toBeGreaterThan(viewport.clientHeight)
    viewport.scrollTop = viewport.scrollHeight
    await expect(viewport.scrollTop).toBeGreaterThan(0)
    await expect(heading.getBoundingClientRect().top).toBe(headingTop)
    const last = canvas.getByRole("button", { name: /製作品 80.*80/ })
    await userEvent.click(last)
    await expect(
      canvas.getByRole("button", { name: "すべて削除" }),
    ).toBeInTheDocument()
  },
}

export const ItemRadiusInteraction: Story = {
  tags: ["interaction"],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const selected = canvas.getByRole("button", { current: true })
    const unselected = canvas.getByRole("button", { name: /甲冑師.*999/ })
    const win = canvasElement.ownerDocument.defaultView
    if (!win) throw new Error("Missing story window")
    const radius = win.getComputedStyle(selected).borderTopLeftRadius
    await expect(Number.parseFloat(radius)).toBeGreaterThan(0)
    await userEvent.hover(unselected)
    await expect(win.getComputedStyle(unselected).borderTopLeftRadius).toBe(
      radius,
    )
    await expect(win.getComputedStyle(selected).borderBottomRightRadius).toBe(
      radius,
    )
  },
}
