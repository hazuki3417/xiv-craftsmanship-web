import { describe, expect, it } from "vitest"
import {
  emptyPlanningState,
  type PlannedProduct,
} from "@/domain/planning/model"
import { planningReducer } from "./reducer"

const product = (recipeId: string, quantity = 1): PlannedProduct => ({
  recipeId,
  quantity,
  selectedRecipeIds: {},
})

const withAcquired = () => {
  let state = planningReducer(emptyPlanningState(), {
    type: "openPreview",
    product: product("recipe-a", 2),
  })
  state = planningReducer(state, { type: "addPreview" })
  state = planningReducer(state, {
    type: "toggleAcquired",
    itemId: "material-x",
    availableItemIds: ["material-x"],
  })
  return planningReducer(state, {
    type: "toggleCompleted",
    recipeId: "recipe-a",
    availableRecipeIds: ["recipe-a"],
  })
}

describe("planningReducer", () => {
  it("adds a preview as a registered product and keeps recipeId identity", () => {
    let state = planningReducer(emptyPlanningState(), {
      type: "openPreview",
      product: product("recipe-a", 2),
    })
    state = planningReducer(state, { type: "addPreview" })
    expect(state.registered).toEqual([product("recipe-a", 2)])
    expect(state.editor).toEqual({ mode: "registered", recipeId: "recipe-a" })
    expect(state.planRevision).toBe(1)
    expect(planningReducer(state, { type: "addPreview" })).toBe(state)
  })

  it("clears all acquisitions for real committed updates, never for no-op changes", () => {
    const state = withAcquired()
    expect(state.acquiredItemIds).toEqual(["material-x"])
    const noop = planningReducer(state, {
      type: "setRegisteredQuantity",
      recipeId: "recipe-a",
      quantity: 2,
    })
    expect(noop).toBe(state)
    const invalid = planningReducer(state, {
      type: "setRegisteredQuantity",
      recipeId: "recipe-a",
      quantity: 1000,
    })
    expect(invalid).toBe(state)
    const updated = planningReducer(state, {
      type: "setRegisteredQuantity",
      recipeId: "recipe-a",
      quantity: 3,
    })
    expect(updated.acquiredItemIds).toEqual([])
    expect(updated.completedRecipeIds).toEqual([])
    expect(updated.planRevision).toBe(state.planRevision + 1)
    expect(updated.registered[0].quantity).toBe(3)
  })

  it("preview edits and selection never reset registered progress", () => {
    const state = withAcquired()
    const preview = planningReducer(state, {
      type: "openPreview",
      product: product("recipe-b", 5),
    })
    const updated = planningReducer(preview, {
      type: "setPreviewQuantity",
      quantity: 8,
    })
    const selected = planningReducer(updated, {
      type: "selectPreviewRecipe",
      itemId: "part",
      recipeId: "part-recipe",
    })
    expect(selected.acquiredItemIds).toEqual(["material-x"])
    expect(selected.completedRecipeIds).toEqual(["recipe-a"])
    expect(selected.registered).toEqual(state.registered)
    expect(selected.planRevision).toBe(state.planRevision)
    expect(selected.editor).toEqual({
      mode: "preview",
      product: {
        ...product("recipe-b", 8),
        selectedRecipeIds: { part: "part-recipe" },
      },
    })
  })

  it("registered intermediate selection clears progress only when changed", () => {
    const state = withAcquired()
    const change = {
      type: "selectRegisteredRecipe",
      recipeId: "recipe-a",
      itemId: "part",
      selectedRecipeId: "r2",
    } as const
    const next = planningReducer(state, change)
    expect(next.registered[0].selectedRecipeIds.part).toBe("r2")
    expect(next.acquiredItemIds).toEqual([])
    expect(next.completedRecipeIds).toEqual([])
    expect(planningReducer(next, change)).toBe(next)
    expect(planningReducer(state, { ...change, recipeId: "missing" })).toBe(
      state,
    )
  })

  it("clear resets registered detail and unregistered preview to none", () => {
    const original = withAcquired()
    const cleared = planningReducer(original, { type: "clearRegistered" })
    expect(cleared.registered).toEqual([])
    expect(cleared.acquiredItemIds).toEqual([])
    expect(cleared.completedRecipeIds).toEqual([])
    expect(cleared.editor).toEqual({ mode: "none" })
    expect(planningReducer(cleared, { type: "clearRegistered" })).toBe(cleared)
    const otherPreview = planningReducer(original, {
      type: "openPreview",
      product: product("recipe-b"),
    })
    expect(
      planningReducer(otherPreview, { type: "clearRegistered" }).editor,
    ).toEqual({ mode: "none" })
  })

  it("unregisters only the chosen recipe and clears progress", () => {
    const state = withAcquired()
    const missing = planningReducer(state, {
      type: "removeRegistered",
      recipeId: "missing",
    })
    expect(missing).toBe(state)
    const removed = planningReducer(state, {
      type: "removeRegistered",
      recipeId: "recipe-a",
    })
    expect(removed.registered).toEqual([])
    expect(removed.editor).toEqual({ mode: "none" })
    expect(removed.acquiredItemIds).toEqual([])
    expect(removed.completedRecipeIds).toEqual([])
  })

  it("will not acquire an item outside the current verified required-material set", () => {
    const state = withAcquired()
    expect(
      planningReducer(state, {
        type: "toggleAcquired",
        itemId: "unknown",
        availableItemIds: ["material-x"],
      }),
    ).toBe(state)
    const undone = planningReducer(state, {
      type: "toggleAcquired",
      itemId: "material-x",
      availableItemIds: ["material-x"],
    })
    expect(undone.acquiredItemIds).toEqual([])
    expect(undone.planRevision).toBe(state.planRevision)
  })

  it("keeps completed and acquired states independent and rejects unknown recipes", () => {
    const state = withAcquired()
    expect(
      planningReducer(state, {
        type: "toggleCompleted",
        recipeId: "unknown",
        availableRecipeIds: ["recipe-a"],
      }),
    ).toBe(state)
    const undone = planningReducer(state, {
      type: "toggleCompleted",
      recipeId: "recipe-a",
      availableRecipeIds: ["recipe-a"],
    })
    expect(undone.completedRecipeIds).toEqual([])
    expect(undone.acquiredItemIds).toEqual(state.acquiredItemIds)
    expect(undone.planRevision).toBe(state.planRevision)
    const unacquired = planningReducer(state, {
      type: "toggleAcquired",
      itemId: "material-x",
      availableItemIds: ["material-x"],
    })
    expect(unacquired.completedRecipeIds).toEqual(state.completedRecipeIds)
  })

  it("does not mutate previous registered plans or acquired IDs", () => {
    const state = withAcquired()
    const before = structuredClone(state)
    planningReducer(state, {
      type: "setRegisteredQuantity",
      recipeId: "recipe-a",
      quantity: 9,
    })
    expect(state).toEqual(before)
  })
})
