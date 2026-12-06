import type { RequiredMaterial } from "@/domain/bom/aggregate";
import type { ItemCategory } from "@/domain/bom/model";

export type ProgressFilter = "pending" | "done";
export type MaterialSortField = "progress" | "name" | "category" | "quantity";
export type MaterialSort = `${MaterialSortField}${"Asc" | "Desc"}`;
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
  return rows.filter(row =>
    row.itemName.includes(query) &&
    view.categories.includes(row.category) &&
    view.progress.includes(acquired.has(row.itemId) ? "done" : "pending"),
  ).sort((a, b) => {
    const primary = view.sort.startsWith("name") ? compareName(a, b)
      : view.sort.startsWith("quantity") ? a.quantity - b.quantity
      : view.sort.startsWith("category") ? categoryOptions.indexOf(a.category) - categoryOptions.indexOf(b.category)
      : Number(acquired.has(a.itemId)) - Number(acquired.has(b.itemId));
    return (view.sort.endsWith("Asc") ? primary : -primary) || compareName(a, b) || (a.itemId < b.itemId ? -1 : a.itemId > b.itemId ? 1 : 0);
  });
}
