import { describe, expect, it } from "vitest"
import type { RequiredMaterial } from "@/domain/bom/aggregate"
import {
  initialMaterialListView,
  nextMaterialSort,
  selectMaterials,
  type MaterialSort,
} from "./materialListView"

const rows: RequiredMaterial[] = [
  { itemId: "b", itemName: "コバルト鉱", category: "leaf", quantity: 12 },
  {
    itemId: "a",
    itemName: "コバルトインゴット",
    category: "intermediate",
    quantity: 6,
  },
  {
    itemId: "c",
    itemName: "ファイアシャード",
    category: "crystal",
    quantity: 12,
  },
  { itemId: "d", itemName: "コバルト鉱", category: "leaf", quantity: 12 },
]
const acquired = new Set(["a"])
describe("selectMaterials", () => {
  it("shows all categories by default without changing source rows", () => {
    const result = selectMaterials(rows, acquired, initialMaterialListView)
    expect(result).toHaveLength(4)
    expect(rows.map((row) => row.itemId)).toEqual(["b", "a", "c", "d"])
    expect(result.map((row) => row.itemId)).toEqual(
      selectMaterials(rows, new Set(), initialMaterialListView).map(
        (row) => row.itemId,
      ),
    )
  })
  it("combines category OR with query and progress AND", () => {
    const result = selectMaterials(rows, acquired, {
      ...initialMaterialListView,
      query: " コバルト ",
      categories: ["leaf", "crystal"],
      progress: ["pending"],
    })
    expect(result.map((row) => row.itemId)).toEqual(["b", "d"])
  })
  it("filters completed items", () => {
    expect(
      selectMaterials(rows, acquired, {
        ...initialMaterialListView,
        progress: ["done"],
      }).map((row) => row.itemId),
    ).toEqual(["a"])
  })
  it("sorts quantities both ways and preserves source order for equal keys", () => {
    const asc = selectMaterials(rows, acquired, {
      ...initialMaterialListView,
      sorts: [{ field: "quantity", direction: "asc" }],
    })
    const desc = selectMaterials(rows, acquired, {
      ...initialMaterialListView,
      sorts: [{ field: "quantity", direction: "desc" }],
    })
    expect(asc.map((row) => row.quantity)).toEqual([6, 12, 12, 12])
    expect(desc.map((row) => row.quantity)).toEqual([12, 12, 12, 6])
    expect(
      desc
        .filter((row) => row.itemName === "コバルト鉱")
        .map((row) => row.itemId),
    ).toEqual(["b", "d"])
  })
  it("sorts names both ways", () => {
    const asc = selectMaterials(rows, acquired, initialMaterialListView)
    const desc = selectMaterials(rows, acquired, {
      ...initialMaterialListView,
      sorts: [{ field: "name", direction: "desc" }],
    })
    expect(asc[0].itemName).toBe(desc[desc.length - 1].itemName)
    expect(desc[0].itemName).toBe(asc[asc.length - 1].itemName)
  })
  it("treats zero checked options as zero results, and all checked as all results", () => {
    expect(
      selectMaterials(rows, acquired, {
        ...initialMaterialListView,
        progress: [],
      }),
    ).toEqual([])
    expect(
      selectMaterials(rows, acquired, {
        ...initialMaterialListView,
        categories: [],
      }),
    ).toEqual([])
    expect(
      selectMaterials(rows, acquired, {
        ...initialMaterialListView,
        progress: ["pending", "done"],
      }),
    ).toHaveLength(4)
    expect(
      selectMaterials(rows, acquired, {
        ...initialMaterialListView,
        categories: ["intermediate", "crystal"],
      })
        .map((row) => row.itemId)
        .sort(),
    ).toEqual(["a", "c"])
  })
  it("keeps sort order unchanged when acquired status changes", () => {
    const cases: readonly (readonly MaterialSort[])[] = [
      [],
      [{ field: "name", direction: "asc" }],
      [{ field: "quantity", direction: "desc" }],
      [
        { field: "category", direction: "asc" },
        { field: "quantity", direction: "desc" },
      ],
    ]
    for (const sorts of cases) {
      const view = { ...initialMaterialListView, sorts }
      expect(selectMaterials(rows, new Set(["c"]), view)).toEqual(
        selectMaterials(rows, acquired, view),
      )
    }
  })
  it("sorts categories in agreed order both ways with stable ties", () => {
    expect(
      selectMaterials(rows, acquired, {
        ...initialMaterialListView,
        sorts: [{ field: "category", direction: "asc" }],
      }).map((row) => row.itemId),
    ).toEqual(["a", "b", "d", "c"])
    expect(
      selectMaterials(rows, acquired, {
        ...initialMaterialListView,
        sorts: [{ field: "category", direction: "desc" }],
      }).map((row) => row.itemId),
    ).toEqual(["c", "b", "d", "a"])
  })
})

describe("nextMaterialSort", () => {
  it("cycles ascending, descending and none for every sortable column", () => {
    for (const field of ["name", "category", "quantity"] as const) {
      const asc = nextMaterialSort([], field)
      expect(asc).toEqual([{ field, direction: "asc" }])
      const desc = nextMaterialSort(asc, field)
      expect(desc).toEqual([{ field, direction: "desc" }])
      expect(nextMaterialSort(desc, field)).toEqual([])
    }
  })
  it("appends, reverses in place and compacts priorities when removed", () => {
    const first = initialMaterialListView.sorts
    const second = nextMaterialSort(first, "category")
    const third = nextMaterialSort(second, "quantity")
    expect(third.map((sort) => sort.field)).toEqual([
      "name",
      "category",
      "quantity",
    ])
    const reversed = nextMaterialSort(third, "name")
    expect(reversed[0]).toEqual({ field: "name", direction: "desc" })
    expect(nextMaterialSort(reversed, "name")).toEqual(third.slice(1))
    expect(first).toEqual([{ field: "name", direction: "asc" }])
  })
  it("uses secondary and tertiary keys before preserving source order", () => {
    const extra: RequiredMaterial[] = [
      { itemId: "z", itemName: "同名", category: "leaf", quantity: 2 },
      { itemId: "y", itemName: "同名", category: "leaf", quantity: 9 },
      { itemId: "x", itemName: "同名", category: "leaf", quantity: 9 },
      { itemId: "w", itemName: "別名", category: "leaf", quantity: 9 },
      { itemId: "v", itemName: "同名", category: "intermediate", quantity: 1 },
    ]
    const sorts: MaterialSort[] = [
      { field: "category", direction: "asc" },
      { field: "quantity", direction: "desc" },
      { field: "name", direction: "asc" },
    ]
    expect(
      selectMaterials(extra, new Set(), {
        ...initialMaterialListView,
        sorts,
      }).map((row) => row.itemId),
    ).toEqual(["v", "y", "x", "w", "z"])
  })
})

describe("unsorted material selection", () => {
  it("preserves source order without mutating the source", () => {
    const result = selectMaterials(rows, acquired, {
      ...initialMaterialListView,
      sorts: [],
    })
    expect(result.map((row) => row.itemId)).toEqual(["b", "a", "c", "d"])
    expect(result).not.toBe(rows)
    expect(rows.map((row) => row.itemId)).toEqual(["b", "a", "c", "d"])
  })
  it("preserves source order while applying filters", () => {
    const result = selectMaterials(rows, acquired, {
      ...initialMaterialListView,
      sorts: [],
      query: "コバルト",
      categories: ["leaf", "intermediate"],
      progress: ["pending", "done"],
    })
    expect(result.map((row) => row.itemId)).toEqual(["b", "a", "d"])
  })
})
