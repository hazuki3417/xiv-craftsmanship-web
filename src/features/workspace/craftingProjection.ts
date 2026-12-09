import {
  aggregateCrafting,
  type CraftingRow,
} from "@/domain/bom/aggregateCrafting"
import type { CalculatedPlan } from "@/domain/bom/calculate"
import type { Recipe } from "@/domain/bom/model"
import type { PlanningState } from "@/domain/planning/model"

export type CraftingProjection =
  | { readonly rows: readonly CraftingRow[]; readonly error?: undefined }
  | { readonly rows: readonly []; readonly error: string }

export function projectCrafting(
  plans: readonly CalculatedPlan[],
  registeredCount: number,
  recipes: Readonly<Record<string, Recipe>>,
): CraftingProjection {
  if (plans.length !== registeredCount)
    return {
      rows: [],
      error: "登録済み製作計画のBOMを計算できません。製作対象は表示しません。",
    }
  try {
    return { rows: aggregateCrafting(plans, recipes) }
  } catch {
    return {
      rows: [],
      error: "製作レシピのデータに不整合があります。製作対象は表示しません。",
    }
  }
}

export function nextCraftingResetNotice(
  previous: PlanningState,
  next: PlanningState,
  notice: boolean,
): boolean {
  if (previous.planRevision !== next.planRevision)
    return notice || previous.completedRecipeIds.length > 0
  if (previous.completedRecipeIds !== next.completedRecipeIds) return false
  return notice
}
