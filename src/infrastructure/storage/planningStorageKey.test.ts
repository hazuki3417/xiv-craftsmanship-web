import { describe, expect, it } from "vitest"
import { PLANNING_STORAGE_KEY } from "#planning-storage-key"
import { PLANNING_STORAGE_KEY as NORMAL_PLANNING_STORAGE_KEY } from "./planningStorageKey"
import { planningStorageKey } from "./planningStorageKey.development"

describe("planning storage keys", () => {
  it("retains the existing normal storage key", () => {
    expect(NORMAL_PLANNING_STORAGE_KEY).toBe("xiv-craftsmanship:planning:v1")
    expect(PLANNING_STORAGE_KEY).toBe(NORMAL_PLANNING_STORAGE_KEY)
    expect(planningStorageKey(false)).toBe(NORMAL_PLANNING_STORAGE_KEY)
  })

  it("does not reuse real browser planning storage in mock mode", () => {
    expect(planningStorageKey(true)).toBe("xiv-craftsmanship:planning:mock:v1")
    expect(planningStorageKey(true)).not.toBe(planningStorageKey(false))
  })
})
