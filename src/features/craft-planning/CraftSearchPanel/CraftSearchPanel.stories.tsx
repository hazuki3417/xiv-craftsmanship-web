import { Box, useCombobox } from "@mantine/core"
import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { expect, fn, userEvent, waitFor, within } from "storybook/test"
import type { CraftSearch } from "@/infrastructure/api/searchCrafts"
import {
  CraftSearchPanel,
  CraftSearchPanelView,
  type SearchState,
} from "./CraftSearchPanel"

const candidates = [
  { recipeId: "1", name: "コバルトインゴット", job: "鍛冶師", craftLevel: 42 },
  { recipeId: "2", name: "コバルトインゴット", job: "甲冑師", craftLevel: 42 },
  {
    recipeId: "3",
    name: "コバルト・非常に長い名前の製作品を確認するための装備",
    job: "甲冑師",
    craftLevel: 50,
  },
]
const search: CraftSearch = async (name) => ({
  items: candidates.filter((item) => item.name.includes(name)),
  hasMore: false,
})
const meta = {
  title: "Features/CraftPlanning/CraftSearchPanel",
  component: CraftSearchPanel,
  decorators: [
    (Story) => (
      <Box maw={340}>
        <Story />
      </Box>
    ),
  ],
  args: { search, onSelect: fn() },
} satisfies Meta<typeof CraftSearchPanel>
export default meta
type Story = StoryObj<typeof meta>

// Keep visual fixtures independent of debounce, input focus and asynchronous play.
function OpenSearchSnapshot({
  result,
  registeredRecipeIds,
}: {
  result: SearchState
  registeredRecipeIds?: readonly string[]
}) {
  const combobox = useCombobox({ opened: true })
  return (
    <CraftSearchPanelView
      query="コバルト"
      result={result}
      registeredRecipeIds={registeredRecipeIds}
      combobox={combobox}
      inputProps={{ readOnly: true }}
    />
  )
}

export const Default: Story = { tags: ["visual", "vrt"] }

const typeQuery = async (canvasElement: HTMLElement) => {
  await userEvent.type(
    within(canvasElement).getByRole("textbox", { name: "アイテム名" }),
    "コバルト",
  )
}

export const Results: Story = {
  tags: ["visual", "vrt", "vrt-search-open"],
  render: () => (
    <OpenSearchSnapshot
      result={{ status: "success", items: candidates, hasMore: false }}
    />
  ),
}
export const ResultsInteraction: Story = {
  tags: ["interaction"],
  play: async ({ canvasElement }) => {
    await typeQuery(canvasElement)
    await waitFor(() =>
      expect(
        within(canvasElement.ownerDocument.body).getByText("鍛冶師 · Lv. 42"),
      ).toBeVisible(),
    )
  },
}
export const Loading: Story = {
  tags: ["visual", "vrt", "vrt-search-open"],
  render: () => <OpenSearchSnapshot result={{ status: "loading" }} />,
}
export const LoadingInteraction: Story = {
  tags: ["interaction"],
  args: { search: () => new Promise(() => {}) },
  play: async ({ canvasElement }) => {
    await typeQuery(canvasElement)
    await waitFor(() =>
      expect(
        within(canvasElement.ownerDocument.body).getByText("検索中..."),
      ).toBeVisible(),
    )
  },
}
export const Empty: Story = {
  tags: ["visual", "vrt", "vrt-search-open"],
  render: () => (
    <OpenSearchSnapshot
      result={{ status: "success", items: [], hasMore: false }}
    />
  ),
}
export const EmptyInteraction: Story = {
  tags: ["interaction"],
  args: { search: async () => ({ items: [], hasMore: false }) },
  play: async ({ canvasElement }) => {
    await typeQuery(canvasElement)
    await waitFor(() =>
      expect(
        within(canvasElement.ownerDocument.body).getByText(
          "該当する製作品がありません",
        ),
      ).toBeVisible(),
    )
  },
}
export const SearchError: Story = {
  tags: ["visual", "vrt", "vrt-search-open"],
  render: () => <OpenSearchSnapshot result={{ status: "error" }} />,
}
export const SearchErrorInteraction: Story = {
  tags: ["interaction"],
  args: {
    search: async () => {
      throw new Error("request failed")
    },
  },
  play: async ({ canvasElement }) => {
    await typeQuery(canvasElement)
    await waitFor(() =>
      expect(
        within(canvasElement.ownerDocument.body).getByText(
          "検索に失敗しました",
        ),
      ).toBeVisible(),
    )
  },
}
export const SelectionAndReopen: Story = {
  tags: ["interaction"],
  args: {
    search: fn(async () => ({ items: candidates, hasMore: false })),
    onSelect: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const body = within(canvasElement.ownerDocument.body)
    await typeQuery(canvasElement)
    await waitFor(() => expect(body.getByText("鍛冶師 · Lv. 42")).toBeVisible())
    await userEvent.click(body.getByText("鍛冶師 · Lv. 42"))
    await expect(args.onSelect).toHaveBeenCalledWith("1", candidates[0])
    await waitFor(() =>
      expect(body.queryByText("鍛冶師 · Lv. 42")).not.toBeInTheDocument(),
    )
    const input = canvas.getByRole("textbox", { name: "アイテム名" })
    await expect(input).toHaveValue("コバルト")
    await userEvent.click(input)
    await waitFor(() => expect(body.getByText("鍛冶師 · Lv. 42")).toBeVisible())
    await expect(args.search).toHaveBeenCalledTimes(1)
    await userEvent.click(canvas.getByRole("button", { name: "検索をクリア" }))
    await expect(input).toHaveValue("")
    await waitFor(() =>
      expect(body.queryByText("鍛冶師 · Lv. 42")).not.toBeInTheDocument(),
    )
  },
}

const fiftyCandidates = Array.from({ length: 50 }, (_, index) => ({
  recipeId: String(index + 1),
  name: `コバルト装備 ${String(index + 1).padStart(2, "0")}`,
  job: "甲冑師",
  craftLevel: 42,
}))

export const TruncatedResults: Story = {
  tags: ["visual", "vrt", "vrt-search-open"],
  render: () => (
    <OpenSearchSnapshot
      result={{ status: "success", items: fiftyCandidates, hasMore: true }}
    />
  ),
}
export const TruncatedResultsInteraction: Story = {
  tags: ["interaction"],
  args: { search: async () => ({ items: fiftyCandidates, hasMore: true }) },
  play: async ({ canvasElement }) => {
    await typeQuery(canvasElement)
    const body = within(canvasElement.ownerDocument.body)
    await waitFor(() =>
      expect(body.getByText("検索結果の一部を表示しています")).toBeVisible(),
    )
    await expect(body.getAllByRole("option")).toHaveLength(50)
  },
}

export const ExactlyAtLimit: Story = {
  tags: ["interaction"],
  args: { search: async () => ({ items: fiftyCandidates, hasMore: false }) },
  play: async ({ canvasElement }) => {
    await typeQuery(canvasElement)
    const body = within(canvasElement.ownerDocument.body)
    await waitFor(() => expect(body.getByText("コバルト装備 01")).toBeVisible())
    await expect(body.getAllByRole("option")).toHaveLength(50)
    await expect(
      body.queryByText("検索結果の一部を表示しています"),
    ).not.toBeInTheDocument()
  },
}

export const RegisteredCandidates: Story = {
  tags: ["visual", "vrt", "vrt-search-open"],
  render: () => (
    <OpenSearchSnapshot
      result={{ status: "success", items: candidates, hasMore: false }}
      registeredRecipeIds={["1", "3"]}
    />
  ),
}
export const RegisteredCandidatesInteraction: Story = {
  tags: ["interaction"],
  args: { registeredRecipeIds: ["1", "3"] },
  play: async ({ canvasElement }) => {
    await typeQuery(canvasElement)
    const body = within(canvasElement.ownerDocument.body)
    await waitFor(() => {
      const registered = body.getAllByText("製作リストに追加済み")
      expect(registered).toHaveLength(2)
      for (const element of registered) expect(element).toBeVisible()
    })
  },
}
export const RegisteredSelectionInteraction: Story = {
  tags: ["interaction"],
  args: { registeredRecipeIds: ["1"], onSelect: fn() },
  play: async ({ canvasElement, args }) => {
    await typeQuery(canvasElement)
    const body = within(canvasElement.ownerDocument.body)
    await waitFor(() =>
      expect(body.getByText("製作リストに追加済み")).toBeVisible(),
    )
    const options = body.getAllByRole("option")
    await expect(options[0]).toHaveAttribute("data-combobox-disabled")
    await userEvent.keyboard("{ArrowDown}{Enter}")
    await expect(args.onSelect).toHaveBeenCalledWith("2", candidates[1])
  },
}
