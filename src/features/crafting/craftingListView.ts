export type CraftingRole = "product" | "intermediate";
export type CraftingProgress = "pending" | "done";
export interface CraftingRow {
  readonly recipeId: string;
  readonly itemName: string;
  readonly job: string;
  readonly craftLevel: number | null;
  readonly roles: readonly CraftingRole[];
  readonly stage: number;
  readonly rounds: number;
  readonly output: number;
}
export type CraftingSortField = "stage" | "name" | "job" | "level" | "rounds" | "output";
export interface CraftingSort {
  readonly field: CraftingSortField;
  readonly direction: "asc" | "desc";
}
export interface CraftingListView {
  readonly query: string;
  readonly progress: readonly CraftingProgress[];
  readonly roles: readonly CraftingRole[];
  readonly jobs: readonly string[];
  readonly sorts: readonly CraftingSort[];
}
export const progressOptions = ["pending", "done"] as const;
export const roleOptions = ["product", "intermediate"] as const;
export const progressLabels: Record<CraftingProgress, string> = { pending: "未製作", done: "製作済み" };
export const roleLabels: Record<CraftingRole, string> = { product: "完成品", intermediate: "中間素材" };
export const initialCraftingListView: CraftingListView = {
  query: "", progress: progressOptions, roles: roleOptions, jobs: [], sorts: [{ field: "stage", direction: "asc" }],
};
const collator = new Intl.Collator("ja");
export function nextCraftingSort(sorts: readonly CraftingSort[], field: CraftingSortField): readonly CraftingSort[] {
  const existing = sorts.find(sort => sort.field === field);
  if (!existing) return [...sorts, { field, direction: "asc" }];
  if (existing.direction === "asc") return sorts.map(sort => sort.field === field ? { ...sort, direction: "desc" } : sort);
  return sorts.filter(sort => sort.field !== field);
}
export function selectCraftingRows(rows: readonly CraftingRow[], completed: ReadonlySet<string>, view: CraftingListView): CraftingRow[] {
  const query = view.query.trim();
  const filtered = rows.filter(row => row.itemName.includes(query)
    && row.roles.some(role => view.roles.includes(role))
    && (view.jobs.length === 0 || view.jobs.includes(row.job))
    && view.progress.includes(completed.has(row.recipeId) ? "done" : "pending"));
  return filtered.sort((a, b) => {
    for (const sort of view.sorts) {
      const comparison = sort.field === "name" ? collator.compare(a.itemName, b.itemName)
        : sort.field === "job" ? collator.compare(a.job, b.job)
        : sort.field === "level" ? (a.craftLevel ?? -1) - (b.craftLevel ?? -1)
        : a[sort.field] - b[sort.field];
      if (comparison !== 0) return sort.direction === "asc" ? comparison : -comparison;
    }
    return 0;
  });
}
