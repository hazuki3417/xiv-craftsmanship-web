import {
  decodePlanningSnapshot,
  encodePlanningSnapshot,
} from "@/application/persistence/snapshot"
import type { PlanningState } from "@/domain/planning/model"

import { PLANNING_STORAGE_KEY } from "#planning-storage-key"

export { PLANNING_STORAGE_KEY }

export interface KeyValueStore {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

export const readPlanningSnapshot = (
  storage: Pick<KeyValueStore, "getItem">,
): PlanningState | null => {
  const raw = storage.getItem(PLANNING_STORAGE_KEY)
  return raw === null ? null : decodePlanningSnapshot(raw)
}

/** One key and one write for the plan and both progress sets. Keep the existing key for v1 migration. */
export const writePlanningSnapshot = (
  storage: Pick<KeyValueStore, "setItem">,
  state: PlanningState,
): void => {
  storage.setItem(PLANNING_STORAGE_KEY, encodePlanningSnapshot(state))
}
