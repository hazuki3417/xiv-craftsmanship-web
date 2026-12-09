import { calculatePlan } from "@/domain/bom/calculate"
import { aggregateCrafting } from "@/domain/bom/aggregateCrafting"
import { aggregateMaterials } from "@/domain/bom/aggregate"
import type { Recipe } from "@/domain/bom/model"
import {
  emptyPlanningState,
  type PlannedProduct,
  type PlanningState,
} from "@/domain/planning/model"
import { decodePlanningSnapshot } from "./snapshot"

export type RestoreResult =
  | {
      readonly status: "ready"
      readonly state: PlanningState
      readonly shouldPersist: boolean
    }
  | { readonly status: "blocked"; readonly reason: string }
  | { readonly status: "invalid"; readonly reason: string }

/**
 * null means authoritative 'recipe no longer exists'.
 * A rejected promise means temporary retrieval failure and must not erase storage.
 */
export type LoadRecipe = (recipeId: string) => Promise<Recipe | null>

export const restorePlanningSession = async (
  rawSnapshot: string | null,
  loadRecipe: LoadRecipe,
): Promise<RestoreResult> => {
  let snapshot: PlanningState | null
  try {
    snapshot = rawSnapshot === null ? null : decodePlanningSnapshot(rawSnapshot)
  } catch {
    return {
      status: "invalid",
      reason: "Invalid or unreadable stored planning data",
    }
  }
  if (!snapshot)
    return {
      status: "ready",
      state: emptyPlanningState(),
      shouldPersist: false,
    }

  const registered: PlannedProduct[] = []
  const plans: ReturnType<typeof calculatePlan>[] = []
  const recipes: Record<string, Recipe> = Object.create(null)
  try {
    for (const product of snapshot.registered) {
      const recipe = await loadRecipe(product.recipeId)
      if (!recipe) continue
      try {
        const calculated = calculatePlan({
          recipe,
          requiredQuantity: product.quantity,
          selectedRecipeIds: product.selectedRecipeIds,
        })
        registered.push(product)
        plans.push(calculated)
        recipes[product.recipeId] = recipe
      } catch {
        // Authoritative recipe data cannot reconstruct this saved registration.
        // Do not substitute a different intermediate recipe.
      }
    }
  } catch {
    // Retain the original raw snapshot; never overwrite with partial restoration.
    return {
      status: "blocked",
      reason: "Recipe data is temporarily unavailable",
    }
  }
  let editor = snapshot.editor
  if (editor.mode === "registered") {
    const selectedRecipeId = editor.recipeId
    if (!registered.some((value) => value.recipeId === selectedRecipeId)) {
      editor = { mode: "none" }
    }
  }
  if (editor.mode === "preview") {
    try {
      const recipe = await loadRecipe(editor.product.recipeId)
      if (!recipe) editor = { mode: "none" }
      else {
        try {
          calculatePlan({
            recipe,
            requiredQuantity: editor.product.quantity,
            selectedRecipeIds: editor.product.selectedRecipeIds,
          })
        } catch {
          editor = { mode: "none" }
        }
      }
    } catch {
      return {
        status: "blocked",
        reason: "Preview recipe is temporarily unavailable",
      }
    }
  }
  const changedPlan = registered.length !== snapshot.registered.length
  const validItems = new Set(
    aggregateMaterials(plans).map((item) => item.itemId),
  )
  const acquiredItemIds = changedPlan
    ? []
    : snapshot.acquiredItemIds.filter((itemId) => validItems.has(itemId))
  // A combined crafting graph can be invalid even if the individual BOMs are valid.
  // In that case keep the saved intent; the crafting projection will show an error.
  let completedRecipeIds: readonly string[] = changedPlan
    ? []
    : snapshot.completedRecipeIds
  if (!changedPlan) {
    try {
      const validRecipes = new Set(
        aggregateCrafting(plans, recipes).map((row) => row.recipeId),
      )
      completedRecipeIds = completedRecipeIds.filter((id) =>
        validRecipes.has(id),
      )
    } catch {
      // Do not discard progress merely because the combined projection failed.
    }
  }
  const state: PlanningState = {
    ...snapshot,
    registered,
    acquiredItemIds,
    completedRecipeIds,
    editor,
    planRevision: changedPlan
      ? snapshot.planRevision + 1
      : snapshot.planRevision,
  }
  const shouldPersist =
    changedPlan ||
    acquiredItemIds.length !== snapshot.acquiredItemIds.length ||
    completedRecipeIds.length !== snapshot.completedRecipeIds.length ||
    JSON.stringify(editor) !== JSON.stringify(snapshot.editor)
  return { status: "ready", state, shouldPersist }
}
