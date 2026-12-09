import { describe, expect, it, vi } from "vitest"
import { sampleRecipe } from "@/infrastructure/api/fixtures/sampleRecipe.fixture"
import { validateRecipe } from "@/infrastructure/api/validateRecipe"
import {
  PLANNING_STORAGE_KEY,
  readPlanningSnapshot,
  writePlanningSnapshot,
} from "@/infrastructure/storage/browserPlanningStore"
import { emptyPlanningState, type PlanningState } from "@/domain/planning/model"
import {
  decodePlanningSnapshot,
  encodePlanningSnapshot,
  InvalidPlanningSnapshotError,
} from "./snapshot"
import { restorePlanningSession } from "./restore"
import { dispatchAndPersist } from "@/application/planning/session"

const fixture = validateRecipe(sampleRecipe)
const state = (): PlanningState => ({
  registered: [{ recipeId: "recipe-root", quantity: 3, selectedRecipeIds: {} }],
  acquiredItemIds: ["crafted-part"],
  completedRecipeIds: ["recipe-part"],
  planRevision: 4,
  editor: { mode: "registered", recipeId: "recipe-root" },
})
const storage = (saved: string | null = null) => {
  let value = saved
  return {
    getItem: vi.fn((key: string) =>
      key === PLANNING_STORAGE_KEY ? value : null,
    ),
    setItem: vi.fn((key: string, next: string) => {
      if (key === PLANNING_STORAGE_KEY) value = next
    }),
  }
}

describe("planning snapshot and restore", () => {
  it("round-trips a versioned snapshot without persisting BOM data", () => {
    const encoded = encodePlanningSnapshot(state())
    expect(decodePlanningSnapshot(encoded)).toEqual(state())
    expect(encoded).not.toContain("crafted-part-itemName")
    expect(JSON.parse(encoded).schemaVersion).toBe(2)
  })

  it("reads version 1 without losing the plan or acquisitions", () => {
    const old = JSON.parse(encodePlanningSnapshot(state()))
    old.schemaVersion = 1
    delete old.completedRecipeIds
    expect(decodePlanningSnapshot(JSON.stringify(old))).toEqual({
      ...state(),
      completedRecipeIds: [],
    })
  })

  it("drops completed recipe IDs outside the reconstructed plan", async () => {
    const result = await restorePlanningSession(
      encodePlanningSnapshot({
        ...state(),
        completedRecipeIds: ["recipe-part", "unknown"],
      }),
      async () => fixture,
    )
    expect(result).toEqual({
      status: "ready",
      state: state(),
      shouldPersist: true,
    })
  })

  it("rejects corrupt, unknown-version, duplicate, or invalid quantity data", () => {
    expect(() => decodePlanningSnapshot("not JSON")).toThrow(
      InvalidPlanningSnapshotError,
    )
    expect(() =>
      decodePlanningSnapshot(
        JSON.stringify({
          ...JSON.parse(encodePlanningSnapshot(state())),
          schemaVersion: 999,
        }),
      ),
    ).toThrow(InvalidPlanningSnapshotError)
    const bad = JSON.parse(encodePlanningSnapshot(state()))
    bad.registered.push(bad.registered[0])
    expect(() => decodePlanningSnapshot(JSON.stringify(bad))).toThrow(
      InvalidPlanningSnapshotError,
    )
    const quantity = JSON.parse(encodePlanningSnapshot(state()))
    quantity.registered[0].quantity = 0
    expect(() => decodePlanningSnapshot(JSON.stringify(quantity))).toThrow(
      InvalidPlanningSnapshotError,
    )
  })

  it("retains the old snapshot when API data is temporarily unavailable", async () => {
    const s = storage(encodePlanningSnapshot(state()))
    const result = await restorePlanningSession(
      s.getItem(PLANNING_STORAGE_KEY),
      async () => {
        throw new Error("offline")
      },
    )
    expect(result.status).toBe("blocked")
    expect(s.setItem).not.toHaveBeenCalled()
    expect(readPlanningSnapshot(s)).toEqual(state())
  })

  it("restores the matching acquisition without changing the plan revision", async () => {
    const s = storage(encodePlanningSnapshot(state()))
    const result = await restorePlanningSession(
      s.getItem(PLANNING_STORAGE_KEY),
      async () => fixture,
    )
    expect(result).toEqual({
      status: "ready",
      state: state(),
      shouldPersist: false,
    })
  })

  it("removes confirmed irrecoverable registrations and clears all acquisitions", async () => {
    const full = state()
    const s = storage(
      encodePlanningSnapshot({
        ...full,
        registered: [
          ...full.registered,
          { recipeId: "gone", quantity: 1, selectedRecipeIds: {} },
        ],
      }),
    )
    const result = await restorePlanningSession(
      s.getItem(PLANNING_STORAGE_KEY),
      async (id) => (id === "gone" ? null : fixture),
    )
    expect(result.status).toBe("ready")
    if (result.status !== "ready") return
    expect(result.state.registered).toHaveLength(1)
    expect(result.state.acquiredItemIds).toEqual([])
    expect(result.state.completedRecipeIds).toEqual([])
    expect(result.state.planRevision).toBe(full.planRevision + 1)
    expect(result.shouldPersist).toBe(true)
  })

  it("does not overwrite unreadable or unknown-version stored data", async () => {
    const s = storage("older unrecognized data")
    const result = await restorePlanningSession(
      s.getItem(PLANNING_STORAGE_KEY),
      async () => fixture,
    )
    expect(result.status).toBe("invalid")
    expect(s.setItem).not.toHaveBeenCalled()
  })

  it("persists plan change and its checkbox reset in one write", () => {
    const s = storage()
    const before = state()
    const save = (next: PlanningState) => writePlanningSnapshot(s, next)
    const after = dispatchAndPersist(
      before,
      { type: "setRegisteredQuantity", recipeId: "recipe-root", quantity: 4 },
      save,
    )
    expect(after.acquiredItemIds).toEqual([])
    expect(after.completedRecipeIds).toEqual([])
    expect(s.setItem).toHaveBeenCalledTimes(1)
    expect(readPlanningSnapshot(s)).toEqual(after)
    expect(
      dispatchAndPersist(
        after,
        { type: "setRegisteredQuantity", recipeId: "recipe-root", quantity: 4 },
        save,
      ),
    ).toBe(after)
    expect(s.setItem).toHaveBeenCalledTimes(1)
    expect(emptyPlanningState().registered).toEqual([])
    writePlanningSnapshot(s, after)
    expect(s.setItem).toHaveBeenCalledTimes(2)
  })
})
