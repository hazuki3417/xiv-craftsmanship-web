import {
  decodePlanningSnapshot,
  encodePlanningSnapshot,
} from "@/application/persistence/snapshot"
import type { PlanningState } from "@/domain/planning/model"

import { isMockApiEnabled } from "@/infrastructure/api/mockMode"

export function planningStorageKey(mock: boolean): string {
  return mock
    ? "xiv-craftsmanship:planning:mock:v1"
    : "xiv-craftsmanship:planning:v1"
}

export const PLANNING_STORAGE_KEY = planningStorageKey(isMockApiEnabled)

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
