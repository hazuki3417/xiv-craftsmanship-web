import { useCallback, useState } from "react"
import { Button, Stack } from "@mantine/core"
import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { expect, fn, spyOn, userEvent, waitFor, within } from "storybook/test"
import type { RequiredMaterial } from "@/domain/bom/aggregate"
import { ApplicationHeader } from "@/features/application-shell/ApplicationHeader/ApplicationHeader"
import { ApplicationShell } from "@/features/application-shell/ApplicationShell/ApplicationShell"
import { WorkflowStepper } from "@/features/workspace/WorkflowStepper"
import {
  ProcurementScreen,
  type ProcurementScreenProps,
} from "./ProcurementScreen"

const materials: RequiredMaterial[] = [
  {
    itemId: "ingot",
    itemName: "コバルトインゴット",
    category: "intermediate",
    quantity: 12,
  },
  { itemId: "ore", itemName: "コバルト鉱", category: "leaf", quantity: 24 },
  { itemId: "iron", itemName: "鉄鉱", category: "leaf", quantity: 6 },
  {
    itemId: "leather",
    itemName: "ボアレザー",
    category: "intermediate",
    quantity: 6,
  },
  { itemId: "hide", itemName: "ボアの粗皮", category: "leaf", quantity: 12 },
  {
    itemId: "fire",
    itemName: "ファイアシャード",
    category: "crystal",
    quantity: 18,
  },
  {
    itemId: "earth",
    itemName: "アースシャード",
    category: "crystal",
    quantity: 1200,
  },
  {
    itemId: "ice",
    itemName: "アイスシャード",
    category: "crystal",
    quantity: 24,
  },
  {
    itemId: "long",
    itemName: "非常に長いアイテム名称の折り返しを確認するためのサンプル素材",
    category: "leaf",
    quantity: 9999,
  },
]
function Prototype({ onToggle, ...args }: ProcurementScreenProps) {
  const [acquired, setAcquired] = useState(args.acquiredItemIds)
  const [notice, setNotice] = useState(args.resetNotice)
  const toggle = useCallback(
    (id: string) => {
      setAcquired((previous) =>
        previous.includes(id)
          ? previous.filter((item) => item !== id)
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
        <WorkflowStepper screen="materials" />
        <ProcurementScreen
          {...args}
          acquiredItemIds={acquired}
          resetNotice={notice}
          onToggle={toggle}
        />
      </Stack>
    </ApplicationShell>
  )
}
const meta = {
  title: "Features/Procurement/ProcurementScreen",
  component: ProcurementScreen,
  parameters: { layout: "fullscreen" },
  render: (args) => <Prototype {...args} />,
  args: {
    materials,
    acquiredItemIds: ["ingot", "ice"],
    hasRegisteredProducts: true,
    onToggle: fn(),
  },
} satisfies Meta<typeof ProcurementScreen>
export default meta
type Story = StoryObj<typeof meta>

// Approved screen states are captured by VRT; interaction stories remain separate.
export const Default: Story = { tags: ["visual", "vrt"] }
export const EmptyPlan: Story = {
  tags: ["visual", "vrt"],
  args: { materials: [], acquiredItemIds: [], hasRegisteredProducts: false },
}
export const AllDone: Story = {
  tags: ["visual", "vrt"],
  args: { acquiredItemIds: materials.map((row) => row.itemId) },
}
export const ResetNotice: Story = {
  tags: ["visual", "vrt"],
  args: { acquiredItemIds: [], resetNotice: true },
}
export const CalculationError: Story = {
  tags: ["visual", "vrt"],
  args: {
    error: "素材データに不整合があります。",
    materials: [],
    acquiredItemIds: [],
  },
}
export const ManyMaterials: Story = {
  tags: ["visual", "vrt"],
  args: {
    materials: Array.from({ length: 80 }, (_, index) => ({
      ...materials[index % materials.length],
      itemId: `item-${index}`,
      itemName: `素材 ${String(index + 1).padStart(2, "0")}`,
    })),
    acquiredItemIds: [],
  },
}
export const FiltersAndCheck: Story = {
  tags: ["interaction"],
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const search = canvas.getByRole("textbox", { name: "素材名検索" })
    const categories = within(
      canvas.getByRole("group", { name: "カテゴリの絞り込み" }),
    )
    const progress = within(
      canvas.getByRole("group", { name: "調達状態の絞り込み" }),
    )
    const toggleFilter = async (
      group: ReturnType<typeof within>,
      label: string,
    ) => {
      await userEvent.click(group.getByRole("checkbox", { name: label }))
    }
    for (const checkbox of [
      ...categories.getAllByRole("checkbox"),
      ...progress.getAllByRole("checkbox"),
    ]) {
      await expect(checkbox).toBeChecked()
    }
    await userEvent.type(search, "コバルト")
    await waitFor(() => expect(canvas.getAllByRole("row")).toHaveLength(3))
    await toggleFilter(categories, "中間素材")
    await toggleFilter(categories, "クリスタル")
    await waitFor(() => expect(canvas.getAllByRole("row")).toHaveLength(2))
    await toggleFilter(progress, "調達済み")
    await userEvent.click(
      canvas.getByRole("checkbox", { name: "コバルト鉱を調達済みにする" }),
    )
    await expect(args.onToggle).toHaveBeenCalledWith("ore")
    await waitFor(() =>
      expect(canvas.getByText("調達済み 3 / 9 品目")).toBeVisible(),
    )
    await waitFor(() =>
      expect(
        within(canvas.getByRole("table")).getByText(
          "条件に一致する素材がありません",
        ),
      ).toBeVisible(),
    )
    await toggleFilter(progress, "未調達")
    await expect(search).toBeEnabled()
    await expect(canvas.getByRole("button", { name: "必要数量" })).toBeEnabled()
    await expect(
      within(canvas.getByRole("table")).getByText(
        "条件に一致する素材がありません",
      ),
    ).toBeVisible()
    await toggleFilter(progress, "未調達")
    await toggleFilter(progress, "調達済み")
    await toggleFilter(categories, "中間素材")
    await toggleFilter(categories, "クリスタル")
    await userEvent.click(canvas.getByRole("button", { name: "検索をクリア" }))
    await waitFor(() => expect(canvas.getAllByRole("row")).toHaveLength(10))
    await expect(
      canvas.getByRole("checkbox", { name: "コバルト鉱を調達済みにする" }),
    ).toBeChecked()
  },
}

export const SortByColumn: Story = {
  tags: ["interaction"],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const table = within(canvas.getByRole("table", { name: "必要素材一覧" }))
    const name = table.getByRole("button", { name: "アイテム名" })
    const quantity = table.getByRole("button", { name: "必要数量" })
    const category = table.getByRole("button", { name: "カテゴリ" })
    const reset = table.getByRole("button", { name: "ソート順をリセット" })
    const quantities = () =>
      table
        .getAllByRole("row")
        .slice(1)
        .map((row) =>
          Number(
            within(row)
              .getAllByRole("cell")
              .at(-1)
              ?.textContent?.replaceAll(",", ""),
          ),
        )
    await expect(reset).toBeDisabled()
    await expect(name).toHaveAttribute("aria-description", "優先順位 1、昇順")
    await userEvent.click(quantity)
    await expect(quantity).toHaveAttribute(
      "aria-description",
      "優先順位 2、昇順",
    )
    await userEvent.click(category)
    await expect(category).toHaveAttribute(
      "aria-description",
      "優先順位 3、昇順",
    )
    await userEvent.click(name)
    await userEvent.click(name)
    await expect(quantity).toHaveAttribute(
      "aria-description",
      "優先順位 1、昇順",
    )
    await expect(category).toHaveAttribute(
      "aria-description",
      "優先順位 2、昇順",
    )
    await expect(quantities()).toEqual([6, 6, 12, 12, 18, 24, 24, 1200, 9999])
    await userEvent.click(quantity)
    await expect(quantities()).toEqual([9999, 1200, 24, 24, 18, 12, 12, 6, 6])
    await userEvent.click(quantity)
    await userEvent.click(category)
    await userEvent.click(category)
    await expect(quantities()).toEqual(materials.map((row) => row.quantity))
    const search = canvas.getByRole("textbox", { name: "素材名検索" })
    await userEvent.type(search, "コバルト")
    const filter = within(
      canvas.getByRole("group", { name: "カテゴリの絞り込み" }),
    ).getByRole("checkbox", { name: "中間素材" })
    await userEvent.click(filter)
    const checkbox = table.getByRole("checkbox", {
      name: "コバルト鉱を調達済みにする",
    })
    await userEvent.click(checkbox)
    await userEvent.click(reset)
    await expect(reset).toBeDisabled()
    await expect(search).toHaveValue("コバルト")
    await expect(filter).not.toBeChecked()
    await expect(checkbox).toBeChecked()
    await expect(name).toHaveAttribute("aria-description", "優先順位 1、昇順")
  },
}

export const EmptyPlanInteraction: Story = {
  tags: ["interaction"],
  args: EmptyPlan.args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(
      canvas.getByRole("heading", { name: "必要素材" }),
    ).toBeVisible()
    await expect(canvas.getByText("調達済み 0 / 0 品目")).toBeVisible()
    await expect(canvas.getByRole("progressbar")).toBeVisible()
    await expect(canvas.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "0",
    )
    await expect(
      within(canvas.getByRole("table")).getByText("製作品が登録されていません"),
    ).toBeVisible()
    await expect(
      canvas.getByRole("textbox", { name: "素材名検索" }),
    ).toBeDisabled()
    await expect(
      canvas.getByRole("button", { name: "アイテム名" }),
    ).toBeDisabled()
    await expect(
      canvas.getByRole("button", { name: "必要数量" }),
    ).toBeDisabled()
    await expect(
      canvas.getByRole("button", { name: "ソート順をリセット" }),
    ).toBeDisabled()
    await expect(
      within(
        canvas.getByRole("group", { name: "カテゴリの絞り込み" }),
      ).getByRole("checkbox", { name: "中間素材" }),
    ).toBeDisabled()
    await expect(
      within(
        canvas.getByRole("group", { name: "調達状態の絞り込み" }),
      ).getByRole("checkbox", { name: "未調達" }),
    ).toBeDisabled()
    await expect(
      canvas.getByRole("button", { name: "カテゴリ" }),
    ).toBeDisabled()
    await expect(
      canvas.queryByRole("button", { name: "調達済み" }),
    ).not.toBeInTheDocument()
    await expect(canvas.getByRole("table")).toBeVisible()
    await expect(
      canvas.queryByRole("button", { name: "計画へ戻る" }),
    ).not.toBeInTheDocument()
  },
}
export const ErrorInteraction: Story = {
  tags: ["interaction"],
  args: CalculationError.args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(
      canvas.getByRole("heading", { name: "必要素材" }),
    ).toBeVisible()
    await expect(canvas.getByText("調達済み - / - 品目")).toBeVisible()
    const progress = canvas.getByRole("progressbar", { name: "調達進捗" })
    await expect(progress).toBeVisible()
    await expect(progress).not.toHaveAttribute("aria-valuenow")
    await expect(canvas.getByRole("alert")).toHaveTextContent(
      "素材データに不整合があります。",
    )
    await expect(
      canvas.getByRole("textbox", { name: "素材名検索" }),
    ).toBeDisabled()
    await expect(
      canvas.getByRole("button", { name: "アイテム名" }),
    ).toBeDisabled()
    await expect(
      canvas.getByRole("button", { name: "必要数量" }),
    ).toBeDisabled()
    await expect(
      canvas.getByRole("button", { name: "ソート順をリセット" }),
    ).toBeDisabled()
    await expect(
      within(
        canvas.getByRole("group", { name: "カテゴリの絞り込み" }),
      ).getByRole("checkbox", { name: "中間素材" }),
    ).toBeDisabled()
    await expect(
      within(
        canvas.getByRole("group", { name: "調達状態の絞り込み" }),
      ).getByRole("checkbox", { name: "未調達" }),
    ).toBeDisabled()
    await expect(
      canvas.getByRole("button", { name: "カテゴリ" }),
    ).toBeDisabled()
    await expect(
      canvas.queryByRole("button", { name: "調達済み" }),
    ).not.toBeInTheDocument()
    await expect(canvas.getByRole("table")).toBeVisible()
    const table = within(canvas.getByRole("table"))
    await expect(table.getByRole("alert")).toBeVisible()
    await expect(table.getAllByRole("row")).toHaveLength(2)
    await expect(
      within(table.getByRole("rowgroup")).getByRole("alert"),
    ).toHaveTextContent("素材データに不整合があります。")
    await expect(
      canvas.queryByText("必要素材はありません"),
    ).not.toBeInTheDocument()
    await expect(
      canvas.queryByText("条件に一致する素材がありません"),
    ).not.toBeInTheDocument()
  },
}

export const AllDoneInteraction: Story = {
  tags: ["interaction"],
  args: AllDone.args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText("調達済み 9 / 9 品目")).toBeVisible()
    await expect(canvas.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "100",
    )
    await expect(
      within(canvas.getByRole("group", { name: "調達状況" })).getByText(
        "調達完了",
      ),
    ).toBeVisible()
    await expect(
      within(canvas.getByRole("table")).queryByText("調達完了"),
    ).not.toBeInTheDocument()
    await expect(canvas.getByRole("table")).toBeVisible()
    await userEvent.click(
      canvas.getByRole("checkbox", { name: "コバルト鉱を調達済みにする" }),
    )
    await waitFor(() =>
      expect(canvas.queryByText("調達完了")).not.toBeInTheDocument(),
    )
    await expect(canvas.getByText("調達済み 8 / 9 品目")).toBeVisible()
  },
}
export const ResetNoticeInteraction: Story = {
  tags: ["interaction"],
  args: ResetNotice.args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const message = "調達済みチェックをリセットしました"
    await expect(canvas.getByText("調達済み 0 / 9 品目")).toBeVisible()
    await expect(canvas.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "0",
    )
    await expect(
      within(canvas.getByRole("group", { name: "調達状況" })).getByText(
        message,
      ),
    ).toBeVisible()
    await expect(
      within(canvas.getByRole("table")).queryByText(message),
    ).not.toBeInTheDocument()
    await expect(canvas.getByRole("table")).toBeVisible()
    await userEvent.click(
      canvas.getByRole("checkbox", { name: "コバルト鉱を調達済みにする" }),
    )
    await waitFor(() =>
      expect(canvas.queryByText(message)).not.toBeInTheDocument(),
    )
    await expect(canvas.getByText("調達済み 1 / 9 品目")).toBeVisible()
  },
}

export const CopyMaterialValues: Story = {
  tags: ["interaction"],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const writeText = spyOn(navigator.clipboard, "writeText").mockResolvedValue(
      undefined,
    )
    try {
      const name = canvas.getByRole("button", {
        name: "コバルトインゴットのアイテム名をコピー",
      })
      await userEvent.click(name)
      await waitFor(() =>
        expect(writeText).toHaveBeenCalledWith("コバルトインゴット"),
      )
      await expect(name).toHaveAccessibleName(
        "コバルトインゴットのアイテム名をコピー（コピー済み）",
      )
      await expect(
        canvas.getByRole("checkbox", {
          name: "コバルトインゴットを調達済みにする",
        }),
      ).toBeChecked()

      const quantity = canvas.getByRole("button", {
        name: "アースシャードの必要数量をコピー",
      })
      await userEvent.click(quantity)
      await waitFor(() => expect(writeText).toHaveBeenCalledWith("1200"))
      await expect(quantity).toHaveAccessibleName(
        "アースシャードの必要数量をコピー（コピー済み）",
      )
      await expect(canvas.getByText("1,200")).toBeVisible()
      await expect(canvas.getByText("調達済み 2 / 9 品目")).toBeVisible()
      await waitFor(
        () =>
          expect(quantity).toHaveAccessibleName(
            "アースシャードの必要数量をコピー",
          ),
        { timeout: 3000 },
      )
    } finally {
      writeText.mockRestore()
    }
  },
}

export const SortByCategory: Story = {
  tags: ["interaction"],
  play: async ({ canvasElement }) => {
    const table = within(within(canvasElement).getByRole("table"))
    const category = table.getByRole("button", { name: "カテゴリ" })
    const name = table.getByRole("button", { name: "アイテム名" })
    await userEvent.click(name)
    await userEvent.click(name)
    const categories = () =>
      table
        .getAllByRole("row")
        .slice(1)
        .map((row) => within(row).getAllByRole("cell")[2].textContent)
    const names = () =>
      table
        .getAllByRole("row")
        .slice(1)
        .map((row) => within(row).getAllByRole("cell")[1].textContent)
    await expect(
      table.queryByRole("button", { name: "調達済み" }),
    ).not.toBeInTheDocument()
    await userEvent.click(category)
    await expect(categories()).toEqual([
      "中間素材",
      "中間素材",
      "末端素材",
      "末端素材",
      "末端素材",
      "末端素材",
      "クリスタル",
      "クリスタル",
      "クリスタル",
    ])
    const before = names()
    await userEvent.click(
      table.getByRole("checkbox", { name: "コバルト鉱を調達済みにする" }),
    )
    await expect(names()).toEqual(before)
    await userEvent.click(category)
    await expect(categories()).toEqual([
      "クリスタル",
      "クリスタル",
      "クリスタル",
      "末端素材",
      "末端素材",
      "末端素材",
      "末端素材",
      "中間素材",
      "中間素材",
    ])
    await userEvent.click(category)
    await expect(
      table.getByRole("columnheader", { name: "カテゴリ" }),
    ).toHaveAttribute("aria-sort", "none")
    await expect(names()).toEqual(materials.map((row) => row.itemName))
    await userEvent.click(category)
    await expect(
      table.getByRole("columnheader", { name: "カテゴリ" }),
    ).toHaveAttribute("aria-sort", "ascending")
  },
}

export const CompactHeaderLayoutInteraction: Story = {
  tags: ["interaction"],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const table = within(canvas.getByRole("table", { name: "必要素材一覧" }))
    const header = table.getAllByRole("row")[0]
    const labels = ["アイテム名", "カテゴリ", "必要数量"]
    const height = header.getBoundingClientRect().height
    for (const label of labels) {
      if (label !== "アイテム名")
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

function ChangingMaterials() {
  const [changed, setChanged] = useState(false)
  const [acquired, setAcquired] = useState<readonly string[]>(["ore"])
  const toggle = useCallback((id: string) => {
    setAcquired((previous) =>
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
          setAcquired([])
        }}
      >
        検証用素材を更新
      </Button>
      <ProcurementScreen
        materials={
          changed
            ? materials.map((row) =>
                row.itemId === "ore" ? { ...row, quantity: 48 } : row,
              )
            : materials
        }
        acquiredItemIds={acquired}
        hasRegisteredProducts
        onToggle={toggle}
      />
    </Stack>
  )
}

export const MaterialUpdatesInteraction: Story = {
  tags: ["interaction"],
  render: () => <ChangingMaterials />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const table = within(canvas.getByRole("table", { name: "必要素材一覧" }))
    const search = canvas.getByRole("textbox", { name: "素材名検索" })
    const ore = () =>
      table.getByRole("checkbox", { name: "コバルト鉱を調達済みにする" })
    const oreQuantity = () => {
      const row = ore().closest<HTMLElement>('[role="row"]')
      if (!row) throw new Error("Missing material row")
      return within(row).getAllByRole("cell")[3]
    }
    await userEvent.type(search, "コバルト鉱")
    await expect(ore()).toBeChecked()
    await expect(oreQuantity()).toHaveTextContent("24")
    await userEvent.click(
      canvas.getByRole("button", { name: "検証用素材を更新" }),
    )
    await expect(search).toHaveValue("コバルト鉱")
    await expect(ore()).not.toBeChecked()
    await expect(oreQuantity()).toHaveTextContent("48")
    await expect(canvas.getByText("調達済み 0 / 9 品目")).toBeVisible()
    await userEvent.click(ore())
    await expect(ore()).toBeChecked()
    await expect(canvas.getByText("調達済み 1 / 9 品目")).toBeVisible()
    await userEvent.click(ore())
    await expect(ore()).not.toBeChecked()
    await expect(canvas.getByText("調達済み 0 / 9 品目")).toBeVisible()
  },
}
