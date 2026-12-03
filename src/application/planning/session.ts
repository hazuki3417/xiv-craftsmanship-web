import type { PlanningAction } from "./reducer";
import { planningReducer } from "./reducer";
import type { PlanningState } from "@/domain/planning/model";
/** Persistence is injected by the composition root: no browser storage dependency. */

/**
 * Headless orchestration for the UI adapter.
 * Do not invoke this during hydration; only after restore returns 'ready'.
 */
export const dispatchAndPersist = (
  current: PlanningState,
  action: PlanningAction,
  persist: (state: PlanningState) => void,
): PlanningState => {
  const next = planningReducer(current, action);
  if (next !== current && action.type !== "restore") {
    persist(next);
  }
  return next;
};
