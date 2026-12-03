import type { PlanningAction } from "./reducer";
import { planningReducer } from "./reducer";
import type { PlanningState } from "@/domain/planning/model";
import type { KeyValueStore } from "@/infrastructure/storage/browserPlanningStore";
import { writePlanningSnapshot } from "@/infrastructure/storage/browserPlanningStore";

/**
 * Headless orchestration for the UI adapter.
 * Do not invoke this during hydration; only after restore returns 'ready'.
 */
export const dispatchAndPersist = (
  current: PlanningState,
  action: PlanningAction,
  storage: Pick<KeyValueStore, "setItem">,
): PlanningState => {
  const next = planningReducer(current, action);
  if (next !== current && action.type !== "restore") {
    writePlanningSnapshot(storage, next);
  }
  return next;
};
