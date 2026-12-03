import type { CalculatedPlan } from "@/domain/bom/calculate";
import { aggregateMaterials, type RequiredMaterial } from "@/domain/bom/aggregate";
import type { ItemCategory } from "@/domain/bom/model";

export type ProgressFilter = "all" | "acquired" | "unacquired";
export type SortKey = "name-asc" | "name-desc" | "quantity-asc" | "quantity-desc";

export interface MaterialListCriteria {
  readonly search: string;
  readonly progress: ProgressFilter;
  /** Empty means all categories; otherwise OR across the chosen categories. */
  readonly categories: readonly ItemCategory[];
  readonly sort: SortKey;
}

export const defaultMaterialListCriteria = (): MaterialListCriteria => ({
  search: "",
  progress: "all",
  categories: [],
  sort: "name-asc",
});

export type MaterialListRow = RequiredMaterial & { readonly acquired: boolean };

export interface MaterialListView {
  readonly rows: readonly MaterialListRow[];
  readonly acquiredCount: number;
  readonly totalCount: number;
  readonly visibleCount: number;
}

export const selectMaterialList = (
  plans: readonly CalculatedPlan[],
  acquiredItemIds: readonly string[],
  criteria: MaterialListCriteria,
): MaterialListView => {
  const required = aggregateMaterials(plans);
  const acquired = new Set(acquiredItemIds);
  const fullRows = required.map((row) => ({ ...row, acquired: acquired.has(row.itemId) }));
  const acquiredCount = fullRows.filter((row) => row.acquired).length;
  const search = criteria.search.trim().toLocaleLowerCase("ja");
  const categories = new Set(criteria.categories);
  const visible = fullRows.filter((row) => {
    if (search && !row.itemName.toLocaleLowerCase("ja").includes(search)) return false;
    if (criteria.progress === "acquired" && !row.acquired) return false;
    if (criteria.progress === "unacquired" && row.acquired) return false;
    if (categories.size > 0 && !categories.has(row.category)) return false;
    return true;
  });
  const compareName = (a: MaterialListRow, b: MaterialListRow): number =>
    a.itemName.localeCompare(b.itemName, "ja") || a.itemId.localeCompare(b.itemId);
  const compareQuantity = (a: MaterialListRow, b: MaterialListRow): number =>
    (a.quantity === b.quantity ? 0 : a.quantity < b.quantity ? -1 : 1) || compareName(a, b);
  const rows = [...visible].sort((a, b) => {
    switch (criteria.sort) {
      case "name-asc": return compareName(a, b);
      case "name-desc": return -compareName(a, b);
      case "quantity-asc": return compareQuantity(a, b);
      case "quantity-desc": return -compareQuantity(a, b);
    }
    return 0;
  });
  return { rows, acquiredCount, totalCount: fullRows.length, visibleCount: rows.length };
};
