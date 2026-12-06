import type { RequiredMaterial } from "@/domain/bom/aggregate";
import type { ItemCategory } from "@/domain/bom/model";

export type ProgressFilter = "all" | "pending" | "done";
export type MaterialSort = "nameAsc" | "nameDesc" | "quantityAsc" | "quantityDesc";
export interface MaterialListView {
  readonly query: string;
  readonly progress: ProgressFilter;
  readonly categories: readonly ItemCategory[];
  readonly sort: MaterialSort;
}

export const initialMaterialListView: MaterialListView = {
  query: "", progress: "all", categories: [], sort: "nameAsc",
};

export const categoryLabels: Record<ItemCategory, string> = {
  intermediate: "中間素材", leaf: "末端素材", crystal: "クリスタル",
};

const collator = new Intl.Collator("ja");

export function selectMaterials(rows: readonly RequiredMaterial[], acquired: ReadonlySet<string>, view: MaterialListView): RequiredMaterial[] {
  const query = view.query.trim();
  const compareName = (a: RequiredMaterial, b: RequiredMaterial) => collator.compare(a.itemName, b.itemName);
  return rows.filter(row =>
    row.itemName.includes(query) &&
    (view.categories.length === 0 || view.categories.includes(row.category)) &&
    (view.progress === "all" || acquired.has(row.itemId) === (view.progress === "done")),
  ).sort((a, b) => {
    const primary = view.sort === "nameAsc" ? compareName(a, b)
      : view.sort === "nameDesc" ? compareName(b, a)
      : view.sort === "quantityAsc" ? a.quantity - b.quantity
      : b.quantity - a.quantity;
    return primary || compareName(a, b) || (a.itemId < b.itemId ? -1 : a.itemId > b.itemId ? 1 : 0);
  });
}
