import { isMockApiEnabled } from "@/infrastructure/api/mockMode"
import { PLANNING_STORAGE_KEY as NORMAL_PLANNING_STORAGE_KEY } from "./planningStorageKey"

export function planningStorageKey(mock: boolean): string {
  return mock
    ? "xiv-craftsmanship:planning:mock:v1"
    : NORMAL_PLANNING_STORAGE_KEY
}

export const PLANNING_STORAGE_KEY = planningStorageKey(isMockApiEnabled)
