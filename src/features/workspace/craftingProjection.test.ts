import { describe, expect, it } from "vitest"
import { planningReducer } from "@/application/planning/reducer"
import { calculatePlan } from "@/domain/bom/calculate"
import type { Recipe } from "@/domain/bom/model"
import { emptyPlanningState } from "@/domain/planning/model"
import { nextCraftingResetNotice, projectCrafting } from "./craftingProjection"

const recipe: Recipe = {
  recipeId: "product",
  itemId: "item",
  itemName: "製品",
  pieces: 2,
  job: "鍛冶師",
  craftLevel: 42,
  materials: [],
}
const plan = calculatePlan({ recipe, requiredQuantity: 5 })
const recipes = { product: recipe }
describe("projectCrafting", () => {
  it("uses only complete registered plans and rejects missing recipes", () => {
    expect(projectCrafting([], 0, recipes)).toEqual({ rows: [] })
    expect(projectCrafting([plan], 1, recipes).rows[0]).toMatchObject({
      rounds: 3,
      output: 6,
      stage: 1,
    })
    expect(projectCrafting([plan], 2, recipes)).toMatchObject({
      rows: [],
      error: expect.any(String),
    })
    expect(projectCrafting([plan], 1, {})).toMatchObject({
      rows: [],
      error: expect.any(String),
    })
  })
  it("notifies only committed plan changes, clears only on crafting toggle", () => {
    const state = {
      ...emptyPlanningState(),
      registered: [{ recipeId: "product", quantity: 5, selectedRecipeIds: {} }],
      completedRecipeIds: ["product"],
    }
    const changed = planningReducer(state, {
      type: "setRegisteredQuantity",
      recipeId: "product",
      quantity: 6,
    })
    expect(nextCraftingResetNotice(state, changed, false)).toBe(true)
    const acquired = planningReducer(changed, {
      type: "toggleAcquired",
      itemId: "ore",
      availableItemIds: ["ore"],
    })
    expect(nextCraftingResetNotice(changed, acquired, true)).toBe(true)
    const completed = planningReducer(acquired, {
      type: "toggleCompleted",
      recipeId: "product",
      availableRecipeIds: ["product"],
    })
    expect(nextCraftingResetNotice(acquired, completed, true)).toBe(false)
    expect(nextCraftingResetNotice(state, state, false)).toBe(false)
  })
})
