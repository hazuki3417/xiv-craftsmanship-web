/**
 * User-owned state only. Recipe/BOM reference data is not persisted here.
 * The identity of a registered product is its recipeId, not its itemId.
 */
export interface PlannedProduct {
  readonly recipeId: string;
  readonly quantity: number;
  /** Intermediate itemId -> chosen recipeId, scoped to this registered product. */
  readonly selectedRecipeIds: Readonly<Record<string, string>>;
}

export type EditorSelection =
  | { readonly mode: "none" }
  | { readonly mode: "preview"; readonly product: PlannedProduct }
  | { readonly mode: "registered"; readonly recipeId: string };

export interface PlanningState {
  readonly registered: readonly PlannedProduct[];
  readonly acquiredItemIds: readonly string[];
  readonly completedRecipeIds: readonly string[];
  readonly planRevision: number;
  readonly editor: EditorSelection;
}

export const emptyPlanningState = (): PlanningState => ({
  registered: [],
  acquiredItemIds: [],
  completedRecipeIds: [],
  planRevision: 0,
  editor: { mode: "none" },
});

export const validFinishedQuantity = (n: number): boolean =>
  Number.isSafeInteger(n) && n >= 1 && n <= 999;

export const sameSelections = (
  a: Readonly<Record<string, string>>,
  b: Readonly<Record<string, string>>,
): boolean => {
  const ak = Object.keys(a);
  return ak.length === Object.keys(b).length && ak.every((key) => a[key] === b[key]);
};

export const sameProduct = (a: PlannedProduct, b: PlannedProduct): boolean =>
  a.recipeId === b.recipeId &&
  a.quantity === b.quantity &&
  sameSelections(a.selectedRecipeIds, b.selectedRecipeIds);
