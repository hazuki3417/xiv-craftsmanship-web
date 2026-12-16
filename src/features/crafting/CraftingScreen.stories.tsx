import { useCallback, useMemo, useState } from "react"
import { Button, Stack } from "@mantine/core"
import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { expect, fn, spyOn, userEvent, waitFor, within } from "storybook/test"
import { ApplicationHeader } from "@/features/application-shell/ApplicationHeader/ApplicationHeader"
import { ApplicationShell } from "@/features/application-shell/ApplicationShell/ApplicationShell"
import { WorkflowStepper } from "@/features/workspace/WorkflowStepper"
import type { CraftingRow } from "./craftingListView"
import { CraftingScreen, type CraftingScreenProps } from "./CraftingScreen"

const rows: CraftingRow[] = [
  {
    recipeId: "armor",
    itemName: "コバルトキュイラス",
    job: "甲冑師",
    craftLevel: 45,
    roles: ["product"],
    stage: 3,
    rounds: 2,
    output: 2,
  },
  {
    recipeId: "ingot",
    itemName: "コバルトインゴット",
    job: "鍛冶師",
    craftLevel: 42,
    roles: ["intermediate"],
    stage: 1,
    rounds: 12,
    output: 24,
  },
  {
    recipeId: "leather",
    itemName: "ボアレザー",
    job: "革細工師",
    craftLevel: 33,
    roles: ["intermediate"],
    stage: 1,
    rounds: 6,
    output: 6,
  },
  {
    recipeId: "plate",
    itemName: "コバルトプレート",
    job: "甲冑師",
    craftLevel: 43,
    roles: ["intermediate"],
    stage: 2,
    rounds: 4,
    output: 4,
  },
  {
    recipeId: "gloves",
    itemName: "コバルトガントレット",
    job: "甲冑師",
    craftLevel: 44,
    roles: ["product"],
    stage: 3,
    rounds: 3,
    output: 3,
  },
  {
    recipeId: "ingot-alt",
    itemName: "コバルトインゴット",
    job: "甲冑師",
    craftLevel: 42,
    roles: ["intermediate"],
    stage: 1,
    rounds: 4,
    output: 8,
  },
]
function Prototype({ onToggle, ...args }: CraftingScreenProps) {
  const [completed, setCompleted] = useState(args.completedRecipeIds)
  const [notice, setNotice] = useState(args.resetNotice)
  const toggle = useCallback(
    (id: string) => {
      setCompleted((previous) =>
        previous.includes(id)
          ? previous.filter((value) => value !== id)
          : [...previous, id],
      )
      setNotice(false)
      onToggle(id)
    },
    [onToggle],
  )
  return (
    <ApplicationShell header={<ApplicationHeader />} fitViewport>
      <Stack gap="sm" style={{ flex: 1, minHeight: 0 }}>
        <WorkflowStepper screen="crafting" />
        <CraftingScreen
          {...args}
          completedRecipeIds={completed}
          resetNotice={notice}
          onToggle={toggle}
        />
      </Stack>
    </ApplicationShell>
  )
}
const meta = {
  title: "Features/Crafting/CraftingScreen",
  component: CraftingScreen,
  parameters: { layout: "fullscreen" },
  render: (args) => <Prototype {...args} />,
  args: {
    rows,
    completedRecipeIds: ["leather"],
    hasRegisteredProducts: true,
    onToggle: fn(),
  },
} satisfies Meta<typeof CraftingScreen>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = { tags: ["visual", "vrt"] }
export const EmptyPlan: Story = {
  tags: ["visual", "vrt"],
  args: { rows: [], completedRecipeIds: [], hasRegisteredProducts: false },
}
export const AllDone: Story = {
  tags: ["visual", "vrt"],
  args: { completedRecipeIds: rows.map((row) => row.recipeId) },
}
export const ResetNotice: Story = {
  tags: ["visual", "vrt"],
  args: { completedRecipeIds: [], resetNotice: true },
}
export const CalculationError: Story = {
  tags: ["visual", "vrt"],
  args: { rows: [], completedRecipeIds: [], error: "製作対象を計算できません" },
}
export const ManyRecipes: Story = {
  tags: ["visual", "vrt"],
  args: {
    rows: Array.from({ length: 80 }, (_, index) => ({
      ...rows[index % rows.length],
      recipeId: `recipe-${index}`,
      itemName:
        index === 0
          ? "非常に長い名称を持つ製作アイテムの表示確認"
          : `製作アイテム ${index + 1}`,
    })),
    completedRecipeIds: [],
  },
}
export const SortInteraction: Story = {
  tags: ["interaction"],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const table = within(canvas.getByRole("table", { name: "製作対象一覧" }))
    const stage = table.getByRole("button", { name: "工程" })
    const rounds = table.getByRole("button", { name: "製作回数" })
    const reset = table.getByRole("button", { name: "ソート順をリセット" })
    await expect(reset).toBeDisabled()
    await expect(stage).toHaveAttribute("aria-description", "優先順位 1、昇順")
    await userEvent.click(rounds)
    await expect(reset).toBeEnabled()
    await expect(rounds).toHaveAttribute("aria-description", "優先順位 2、昇順")
    await userEvent.click(stage)
    await expect(stage).toHaveAttribute("aria-description", "優先順位 1、降順")
    await userEvent.click(stage)
    await expect(stage).toHaveAttribute("aria-description", "指定なし")
    await expect(rounds).toHaveAttribute("aria-description", "優先順位 1、昇順")
    const search = canvas.getByRole("textbox", { name: "製作対象検索" })
    await userEvent.type(search, "コバルト")
    const productFilter = within(
      canvas.getByRole("group", { name: "区分の絞り込み" }),
    ).getByRole("checkbox", { name: "完成品" })
    await userEvent.click(productFilter)
    const checkbox = table.getByRole("checkbox", {
      name: "コバルトインゴット（鍛冶師・Lv. 42）を製作済みにする",
    })
    await userEvent.click(checkbox)
    await userEvent.click(reset)
    await expect(reset).toBeDisabled()
    await expect(search).toHaveValue("コバルト")
    await expect(productFilter).not.toBeChecked()
    await expect(checkbox).toBeChecked()
    await expect(stage).toHaveAttribute("aria-description", "優先順位 1、昇順")
    await expect(rounds).toHaveAttribute("aria-description", "指定なし")
  },
}
export const FilterAndCheckInteraction: Story = {
  tags: ["interaction"],
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const search = canvas.getByRole("textbox", { name: "製作対象検索" })
    await userEvent.type(search, "コバルトインゴット")
    const table = within(canvas.getByRole("table", { name: "製作対象一覧" }))
    await expect(table.getAllByRole("row")).toHaveLength(3)
    await userEvent.click(
      table.getByRole("checkbox", {
        name: "コバルトインゴット（鍛冶師・Lv. 42）を製作済みにする",
      }),
    )
    await expect(args.onToggle).toHaveBeenCalledWith("ingot")
    await expect(
      table.getByRole("checkbox", {
        name: "コバルトインゴット（甲冑師・Lv. 42）を製作済みにする",
      }),
    ).not.toBeChecked()
    await expect(canvas.getByText("製作済み 2 / 6 品目")).toBeVisible()
    await userEvent.click(
      within(
        canvas.getByRole("group", { name: "製作状態の絞り込み" }),
      ).getByRole("checkbox", { name: "製作済み" }),
    )
    await expect(table.getAllByRole("row")).toHaveLength(2)
  },
}

const allJobs = [
  "木工師",
  "鍛冶師",
  "甲冑師",
  "彫金師",
  "革細工師",
  "裁縫師",
  "錬金術師",
  "調理師",
]
const boundaryRows: CraftingRow[] = allJobs.map((job, index) => ({
  recipeId: `boundary-${index}`,
  itemName:
    index === 0
      ? "非常に長い名称を持つ高品質な強化型ディフェンダーチェストピース特別仕様"
      : `境界製作品 ${index + 1}`,
  job,
  craftLevel: 100,
  roles: index === 0 ? ["product", "intermediate"] : ["intermediate"],
  stage: index + 1,
  rounds: 332667 + index,
  output: 998001 + index * 3,
}))
export const LongNamesAndLargeQuantities: Story = {
  tags: ["visual", "vrt"],
  args: { rows: boundaryRows, completedRecipeIds: [] },
}
export const AllSortPrioritiesInteraction: Story = {
  tags: ["interaction"],
  args: LongNamesAndLargeQuantities.args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const table = within(canvas.getByRole("table", { name: "製作対象一覧" }))
    const header = table.getAllByRole("row")[0]
    const height = header.getBoundingClientRect().height
    for (const [index, label] of [
      "アイテム名",
      "ジョブ",
      "Lv.",
      "製作回数",
      "完成数量",
    ].entries()) {
      const button = table.getByRole("button", { name: label })
      await userEvent.click(button)
      await expect(button).toHaveAttribute(
        "aria-description",
        `優先順位 ${index + 2}、昇順`,
      )
    }
    await expect(header.getBoundingClientRect().height).toBeLessThanOrEqual(
      height + 1,
    )
    await userEvent.click(
      table.getByRole("button", { name: "ソート順をリセット" }),
    )
    await expect(
      table.getByRole("button", { name: "ソート順をリセット" }),
    ).toBeDisabled()
  },
}

export const CompactHeaderLayoutInteraction: Story = {
  tags: ["interaction"],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const table = within(canvas.getByRole("table", { name: "製作対象一覧" }))
    const header = table.getAllByRole("row")[0]
    const labels = [
      "工程",
      "アイテム名",
      "ジョブ",
      "Lv.",
      "製作回数",
      "完成数量",
    ]
    if (
      canvasElement.ownerDocument.defaultView?.matchMedia("(width < 48em)")
        .matches
    ) {
      const name = table
        .getByRole("button", { name: "アイテム名" })
        .closest('[role="columnheader"]')
      const stage = table
        .getByRole("button", { name: "工程" })
        .closest('[role="columnheader"]')
      if (!name || !stage) throw new Error("Missing column header")
      await expect(name.getBoundingClientRect().bottom).toBeLessThanOrEqual(
        stage.getBoundingClientRect().top,
      )
    }
    const height = header.getBoundingClientRect().height
    for (const label of labels) {
      if (label !== "工程")
        await userEvent.click(table.getByRole("button", { name: label }))
    }
    await expect(
      Math.abs(header.getBoundingClientRect().height - height),
    ).toBeLessThanOrEqual(1)
    for (const label of labels) {
      const button = table.getByRole("button", { name: label })
      const cell = button.closest('[role="columnheader"]')
      if (!cell) throw new Error("Missing column header")
      const bounds = cell.getBoundingClientRect()
      const rect = button.getBoundingClientRect()
      await expect(rect.left).toBeGreaterThanOrEqual(bounds.left - 1)
      await expect(rect.right).toBeLessThanOrEqual(bounds.right + 1)
      await expect(button.scrollWidth).toBeLessThanOrEqual(
        button.clientWidth + 1,
      )
    }
  },
}

export const CopyCraftingValuesInteraction: Story = {
  tags: ["interaction"],
  args: LongNamesAndLargeQuantities.args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const row = canvas
      .getByRole("checkbox", { name: /非常に長い名称.*木工師/ })
      .closest('[role="row"]')
    if (!(row instanceof HTMLElement)) throw new Error("Missing crafting row")
    const cells = within(row)
    const writeText = spyOn(navigator.clipboard, "writeText").mockResolvedValue(
      undefined,
    )
    try {
      for (const [label, value] of [
        ["アイテム名", boundaryRows[0].itemName],
        ["製作回数", "332667"],
        ["完成数量", "998001"],
      ]) {
        const button = cells.getByRole("button", {
          name: new RegExp(label + "をコピー$"),
        })
        await userEvent.click(button)
        await waitFor(() => expect(writeText).toHaveBeenLastCalledWith(value))
        await expect(button).toHaveAccessibleName(new RegExp("コピー済み"))
      }
      await expect(cells.getByRole("checkbox")).not.toBeChecked()
      await expect(canvas.getByText("製作済み 0 / 8 品目")).toBeVisible()
    } finally {
      writeText.mockRestore()
    }
  },
}

export const JobAndRoleFiltersInteraction: Story = {
  tags: ["interaction"],
  args: LongNamesAndLargeQuantities.args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const body = within(canvasElement.ownerDocument.body)
    const table = within(canvas.getByRole("table", { name: "製作対象一覧" }))
    const jobs = canvas.getByRole("combobox", { name: "ジョブの絞り込み" })
    for (const job of ["木工師", "鍛冶師"]) {
      // MultiSelect may keep its dropdown open after selecting an option.
      if (!body.queryByRole("option", { name: job }))
        await userEvent.click(jobs)
      await userEvent.click(await body.findByRole("option", { name: job }))
      await userEvent.keyboard("{Escape}")
    }
    await expect(table.getAllByRole("checkbox")).toHaveLength(2)
    const roles = within(canvas.getByRole("group", { name: "区分の絞り込み" }))
    await userEvent.click(roles.getByRole("checkbox", { name: "中間素材" }))
    await expect(table.getAllByRole("checkbox")).toHaveLength(1)
    await expect(table.getByRole("checkbox", { name: /木工師/ })).toBeVisible()
    await userEvent.click(roles.getByRole("checkbox", { name: "完成品" }))
    await expect(
      table.getByText("条件に一致する製作対象がありません"),
    ).toBeVisible()
    await userEvent.click(roles.getByRole("checkbox", { name: "中間素材" }))
    await expect(table.getAllByRole("checkbox")).toHaveLength(2)
    await userEvent.click(jobs)
    await userEvent.keyboard("{Backspace}{Backspace}{Escape}")
    await expect(table.getAllByRole("checkbox")).toHaveLength(8)
    await expect(canvas.getByText("製作済み 0 / 8 品目")).toBeVisible()
  },
}

export const EmptyPlanInteraction: Story = {
  tags: ["interaction"],
  args: EmptyPlan.args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const table = within(canvas.getByRole("table", { name: "製作対象一覧" }))
    await expect(table.getByText("製作品が登録されていません")).toBeVisible()
    await expect(
      canvas.getByRole("textbox", { name: "製作対象検索" }),
    ).toBeDisabled()
    await expect(
      canvas.getByRole("combobox", { name: "ジョブの絞り込み" }),
    ).toBeDisabled()
    for (const button of table.getAllByRole("button"))
      await expect(button).toBeDisabled()
    await expect(table.queryByRole("checkbox")).not.toBeInTheDocument()
    await expect(canvas.getByText("製作済み 0 / 0 品目")).toBeVisible()
  },
}

export const AllDoneInteraction: Story = {
  tags: ["interaction"],
  args: AllDone.args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText("製作完了")).toBeVisible()
    await expect(canvas.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "100",
    )
    await userEvent.click(
      canvas.getByRole("checkbox", { name: /コバルトキュイラス.*製作済み/ }),
    )
    await expect(canvas.queryByText("製作完了")).not.toBeInTheDocument()
    await expect(canvas.getByText("製作済み 5 / 6 品目")).toBeVisible()
  },
}

function ChangingCraftingRows() {
  const [changed, setChanged] = useState(false)
  const [completed, setCompleted] = useState<readonly string[]>(["ingot"])
  const currentRows = useMemo(
    () =>
      changed
        ? rows.map((row) =>
            row.recipeId === "ingot"
              ? { ...row, rounds: 24, output: 48, stage: 2 }
              : row,
          )
        : rows,
    [changed],
  )
  const toggle = useCallback((id: string) => {
    setCompleted((previous) =>
      previous.includes(id)
        ? previous.filter((value) => value !== id)
        : [...previous, id],
    )
  }, [])
  return (
    <Stack>
      <Button
        onClick={() => {
          setChanged(true)
          setCompleted([])
        }}
      >
        検証用製作対象を更新
      </Button>
      <CraftingScreen
        rows={currentRows}
        completedRecipeIds={completed}
        hasRegisteredProducts
        onToggle={toggle}
      />
    </Stack>
  )
}

export const CraftingRowUpdatesInteraction: Story = {
  tags: ["interaction"],
  render: () => <ChangingCraftingRows />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const table = within(canvas.getByRole("table", { name: "製作対象一覧" }))
    const search = canvas.getByRole("textbox", { name: "製作対象検索" })
    const ingot = () =>
      table.getByRole("checkbox", {
        name: "コバルトインゴット（鍛冶師・Lv. 42）を製作済みにする",
      })
    const other = () =>
      table.getByRole("checkbox", {
        name: "コバルトインゴット（甲冑師・Lv. 42）を製作済みにする",
      })
    const cells = () => {
      const row = ingot().closest<HTMLElement>('[role="row"]')
      if (!row) throw new Error("Missing crafting row")
      return within(row).getAllByRole("cell")
    }
    await userEvent.type(search, "コバルトインゴット")
    await expect(ingot()).toBeChecked()
    await expect(other()).not.toBeChecked()
    await expect(cells()[1]).toHaveTextContent("1")
    await expect(cells()[5]).toHaveTextContent("12")
    await expect(cells()[6]).toHaveTextContent("24")
    await userEvent.click(
      canvas.getByRole("button", { name: "検証用製作対象を更新" }),
    )
    await expect(search).toHaveValue("コバルトインゴット")
    await expect(ingot()).not.toBeChecked()
    await expect(cells()[1]).toHaveTextContent("2")
    await expect(cells()[5]).toHaveTextContent("24")
    await expect(cells()[6]).toHaveTextContent("48")
    await expect(canvas.getByText("製作済み 0 / 6 品目")).toBeVisible()
    await userEvent.click(ingot())
    await expect(ingot()).toBeChecked()
    await expect(other()).not.toBeChecked()
    await expect(canvas.getByText("製作済み 1 / 6 品目")).toBeVisible()
    await userEvent.click(ingot())
    await expect(ingot()).not.toBeChecked()
    await expect(canvas.getByText("製作済み 0 / 6 品目")).toBeVisible()
  },
}
