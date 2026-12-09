import type { RequiredMaterial } from "@/domain/bom/aggregate"
import type { ItemCategory } from "@/domain/bom/model"

export type ProgressFilter = "pending" | "done"
export type MaterialSortField = "name" | "category" | "quantity"
export interface MaterialSort {
  readonly field: MaterialSortField
  readonly direction: "asc" | "desc"
}

export function nextMaterialSort(
  sorts: readonly MaterialSort[],
  field: MaterialSortField,
): readonly MaterialSort[] {
  const existing = sorts.find((sort) => sort.field === field)
  if (!existing) return [...sorts, { field, direction: "asc" }]
  if (existing.direction === "asc")
    return sorts.map((sort) =>
      sort.field === field ? { ...sort, direction: "desc" } : sort,
    )
  return sorts.filter((sort) => sort.field !== field)
}
export interface MaterialListView {
  readonly query: string
  readonly progress: readonly ProgressFilter[]
  readonly categories: readonly ItemCategory[]
  readonly sorts: readonly MaterialSort[]
}

export const progressLabels: Record<ProgressFilter, string> = {
  pending: "未調達",
  done: "調達済み",
}
export const categoryLabels: Record<ItemCategory, string> = {
  intermediate: "中間素材",
  leaf: "末端素材",
  crystal: "クリスタル",
}
export const progressOptions = ["pending", "done"] as const
export const categoryOptions = ["intermediate", "leaf", "crystal"] as const

export const initialMaterialListView: MaterialListView = {
  query: "",
  progress: progressOptions,
  categories: categoryOptions,
  sorts: [{ field: "name", direction: "asc" }],
}

const collator = new Intl.Collator("ja")

export function selectMaterials(
  rows: readonly RequiredMaterial[],
  acquired: ReadonlySet<string>,
  view: MaterialListView,
): RequiredMaterial[] {
  const query = view.query.trim()
  const compareName = (a: RequiredMaterial, b: RequiredMaterial) =>
    collator.compare(a.itemName, b.itemName)
  const filtered = rows.filter(
    (row) =>
      row.itemName.includes(query) &&
      view.categories.includes(row.category) &&
      view.progress.includes(acquired.has(row.itemId) ? "done" : "pending"),
  )
  return filtered.sort((a, b) => {
    for (const sort of view.sorts) {
      const comparison =
        sort.field === "name"
          ? compareName(a, b)
          : sort.field === "quantity"
            ? a.quantity - b.quantity
            : categoryOptions.indexOf(a.category) -
              categoryOptions.indexOf(b.category)
      if (comparison !== 0)
        return sort.direction === "asc" ? comparison : -comparison
    }
    return 0
  })
}
