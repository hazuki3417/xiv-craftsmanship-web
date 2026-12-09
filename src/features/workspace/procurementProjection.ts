import {
  aggregateMaterials,
  type RequiredMaterial,
} from "@/domain/bom/aggregate"
import type { CalculatedPlan } from "@/domain/bom/calculate"
import type { PlanningState } from "@/domain/planning/model"

export type ProcurementProjection =
  | {
      readonly materials: readonly RequiredMaterial[]
      readonly error?: undefined
    }
  | { readonly materials: readonly []; readonly error: string }

/** Never expose partial registered-plan aggregation as a successful result. */
export function projectProcurement(
  plans: readonly CalculatedPlan[],
  registeredCount: number,
): ProcurementProjection {
  if (plans.length !== registeredCount) {
    return {
      materials: [],
      error: "登録済み製作計画のBOMを計算できません。必要素材は表示しません。",
    }
  }
  try {
    return { materials: aggregateMaterials(plans) }
  } catch {
    return {
      materials: [],
      error: "素材データに不整合があります。必要素材は表示しません。",
    }
  }
}

/** Transient notification, derived only from a successfully committed transition. */
export function nextProcurementResetNotice(
  previous: PlanningState,
  next: PlanningState,
  notice: boolean,
): boolean {
  if (previous.planRevision !== next.planRevision) {
    return notice || previous.acquiredItemIds.length > 0
  }
  if (previous.acquiredItemIds !== next.acquiredItemIds) return false
  return notice
}
