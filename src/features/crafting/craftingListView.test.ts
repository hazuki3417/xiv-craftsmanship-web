import { describe, expect, it } from "vitest"
import {
  type CraftingRow,
  initialCraftingListView,
  nextCraftingSort,
  selectCraftingRows,
} from "./craftingListView"

const row = (
  recipeId: string,
  stage: number,
  job: string,
  rounds: number,
): CraftingRow => ({
  recipeId,
  stage,
  job,
  rounds,
  itemName: "素材",
  craftLevel: 40,
  roles: ["intermediate"],
  output: rounds * 2,
})
const rows = [
  row("c", 2, "鍛冶師", 4),
  row("b", 1, "鍛冶師", 3),
  row("a", 1, "甲冑師", 5),
]
const ids = (value: readonly CraftingRow[]) =>
  value.map((item) => item.recipeId)
describe("crafting list", () => {
  it("cycles sort priority without changing other fields", () => {
    const initial = initialCraftingListView.sorts
    const two = nextCraftingSort(initial, "rounds")
    expect(two).toEqual([
      { field: "stage", direction: "asc" },
      { field: "rounds", direction: "asc" },
    ])
    const desc = nextCraftingSort(two, "stage")
    expect(desc[0].direction).toBe("desc")
    expect(nextCraftingSort(desc, "stage")).toEqual([
      { field: "rounds", direction: "asc" },
    ])
    expect(initial).toEqual([{ field: "stage", direction: "asc" }])
  })
  it("sorts lexicographically by priority, preserves source on ties and no sort", () => {
    const completed = new Set<string>()
    expect(
      ids(selectCraftingRows(rows, completed, initialCraftingListView)),
    ).toEqual(["b", "a", "c"])
    expect(
      ids(
        selectCraftingRows(rows, completed, {
          ...initialCraftingListView,
          sorts: [
            { field: "stage", direction: "asc" },
            { field: "rounds", direction: "desc" },
          ],
        }),
      ),
    ).toEqual(["a", "b", "c"])
    expect(
      ids(
        selectCraftingRows(rows, completed, {
          ...initialCraftingListView,
          sorts: [],
        }),
      ),
    ).toEqual(["c", "b", "a"])
    expect(ids(rows)).toEqual(["c", "b", "a"])
  })
  it("combines search, role, job and progress filters", () => {
    const completed = new Set(["c"])
    const view = {
      ...initialCraftingListView,
      query: " 素材 ",
      jobs: ["鍛冶師"],
      progress: ["pending"] as const,
    }
    expect(ids(selectCraftingRows(rows, completed, view))).toEqual(["b"])
    expect(selectCraftingRows(rows, completed, { ...view, roles: [] })).toEqual(
      [],
    )
    expect(
      selectCraftingRows(rows, completed, { ...view, progress: [] }),
    ).toEqual([])
  })
  it("includes a dual-role recipe in either role and combines multiple jobs with OR", () => {
    const both: CraftingRow = { ...rows[0], roles: ["product", "intermediate"] }
    const onlyProduct: CraftingRow = { ...rows[2], roles: ["product"] }
    const all = [both, rows[1], onlyProduct]
    const select = (roles: CraftingRow["roles"], jobs: string[] = []) =>
      ids(
        selectCraftingRows(all, new Set(), {
          ...initialCraftingListView,
          roles,
          jobs,
          sorts: [],
        }),
      )
    expect(select(["product"])).toEqual(["c", "a"])
    expect(select(["intermediate"])).toEqual(["c", "b"])
    expect(select(["product", "intermediate"], ["鍛冶師", "甲冑師"])).toEqual([
      "c",
      "b",
      "a",
    ])
    expect(select(["product"], ["鍛冶師"])).toEqual(["c"])
  })
})
