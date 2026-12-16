import { calculatePlan, type CalculatedPlan } from "@/domain/bom/calculate"
import type { Recipe } from "@/domain/bom/model"
import type { PlannedProduct } from "@/domain/planning/model"

export function calculateRegisteredPlans(
  ready: boolean,
  registered: readonly PlannedProduct[],
  recipes: Readonly<Record<string, Recipe>>,
): { readonly plans: readonly CalculatedPlan[]; readonly error: string | null } {
  if (!ready) return { plans: [], error: null }
  try {
    const plans = registered.map((product) => {
      const recipe = recipes[product.recipeId]
      if (!recipe) throw new Error("Missing registered recipe data")
      return calculatePlan({
        recipe,
        requiredQuantity: product.quantity,
        selectedRecipeIds: product.selectedRecipeIds,
      })
    })
    return { plans, error: null }
  } catch {
    return {
      plans: [],
      error:
        "登録済み製作計画のBOMを計算できません。必要素材は表示しません。",
    }
  }
}

export function calculatePreviewPlan(
  ready: boolean,
  product: PlannedProduct | null,
  recipe: Recipe | undefined,
): { readonly plan: CalculatedPlan | null; readonly error: string | null } {
  if (!ready || !product || !recipe) return { plan: null, error: null }
  try {
    return {
      plan: calculatePlan({
        recipe,
        requiredQuantity: product.quantity,
        selectedRecipeIds: product.selectedRecipeIds,
      }),
      error: null,
    }
  } catch {
    return {
      plan: null,
      error: "プレビューのレシピ選択を計算できません。",
    }
  }
}
