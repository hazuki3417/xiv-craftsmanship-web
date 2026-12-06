import type { RequiredMaterial } from "@/domain/bom/aggregate";
import type { ItemCategory } from "@/domain/bom/model";

export type ProgressFilter = "pending" | "done";
export type MaterialSortField = "name" | "category" | "quantity";
export type MaterialSort = "none" | `${MaterialSortField}${"Asc" | "Desc"}`;

export function nextMaterialSort(sort: MaterialSort, field: MaterialSortField): MaterialSort {
  if (sort === `${field}Asc`) return `${field}Desc`;
  if (sort === `${field}Desc`) return "none";
  return `${field}Asc`;
}
export interface MaterialListView {
  readonly query: string;
  readonly progress: readonly ProgressFilter[];
  readonly categories: readonly ItemCategory[];
  readonly sort: MaterialSort;
}

export const progressLabels: Record<ProgressFilter, string> = {
  pending: "未調達", done: "調達済み",
};
export const categoryLabels: Record<ItemCategory, string> = {
  intermediate: "中間素材", leaf: "末端素材", crystal: "クリスタル",
};
export const progressOptions = ["pending", "done"] as const;
export const categoryOptions = ["intermediate", "leaf", "crystal"] as const;

export const initialMaterialListView: MaterialListView = {
  query: "", progress: progressOptions, categories: categoryOptions, sort: "nameAsc",
};

const collator = new Intl.Collator("ja");

export function selectMaterials(rows: readonly RequiredMaterial[], acquired: ReadonlySet<string>, view: MaterialListView): RequiredMaterial[] {
  const query = view.query.trim();
  const compareName = (a: RequiredMaterial, b: RequiredMaterial) => collator.compare(a.itemName, b.itemName);
  const filtered = rows.filter(row =>
    row.itemName.includes(query) &&
    view.categories.includes(row.category) &&
    view.progress.includes(acquired.has(row.itemId) ? "done" : "pending"),
  );
  if (view.sort === "none") return filtered;
  return filtered.sort((a, b) => {
    const primary = view.sort.startsWith("name") ? compareName(a, b)
      : view.sort.startsWith("quantity") ? a.quantity - b.quantity
      : categoryOptions.indexOf(a.category) - categoryOptions.indexOf(b.category);
    return (view.sort.endsWith("Asc") ? primary : -primary) || compareName(a, b) || (a.itemId < b.itemId ? -1 : a.itemId > b.itemId ? 1 : 0);
  });
}
