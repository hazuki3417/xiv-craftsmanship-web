import { describe, expect, it } from "vitest"
import type { Recipe } from "@/domain/bom/model"
import {
  calculatePreviewPlan,
  calculateRegisteredPlans,
} from "./planningCalculation"

const recipe: Recipe = {
  recipeId: "product",
  itemId: "product-item",
  itemName: "製作品",
  job: "鍛冶師",
  pieces: 2,
  materials: [
    {
      itemId: "ore",
      itemName: "鉱石",
      quantity: 3,
      usage: "material",
      isCraftable: false,
      isCrystal: false,
      recipes: [],
    },
  ],
}
const product = {
  recipeId: recipe.recipeId,
  quantity: 3,
  selectedRecipeIds: {},
}
const recipes = { [recipe.recipeId]: recipe }

describe("calculateRegisteredPlans", () => {
  it("calculates only when ready and uses the current quantities and recipes", () => {
    expect(calculateRegisteredPlans(false, [product], recipes)).toEqual({
      plans: [],
      error: null,
    })
    const first = calculateRegisteredPlans(true, [product], recipes)
    expect(first.error).toBeNull()
    expect(first.plans[0].craftingRounds).toBe(2)
    expect(first.plans[0].materials[0].requiredQuantity).toBe(6)

    const updated = calculateRegisteredPlans(
      true,
      [{ ...product, quantity: 5 }],
      {
        [recipe.recipeId]: {
          ...recipe,
          materials: [{ ...recipe.materials[0], quantity: 4 }],
        },
      },
    )
    expect(updated.error).toBeNull()
    expect(updated.plans[0].craftingRounds).toBe(3)
    expect(updated.plans[0].materials[0].requiredQuantity).toBe(12)
    expect(first.plans[0].materials[0].requiredQuantity).toBe(6)
  })

  it("discards partial plans after a missing or invalid recipe and recovers", () => {
    const missing = { ...product, recipeId: "missing" }
    const invalid = {
      ...product,
      recipeId: "invalid",
    }
    const allRecipes = {
      ...recipes,
      invalid: { ...recipe, recipeId: "invalid", pieces: 0 },
    }
    for (const other of [missing, invalid]) {
      expect(
        calculateRegisteredPlans(true, [product, other], allRecipes),
      ).toMatchObject({
        plans: [],
        error: expect.any(String),
      })
    }
    expect(calculateRegisteredPlans(true, [product], recipes)).toMatchObject({
      plans: [{ recipeId: product.recipeId }],
      error: null,
    })
  })
})

describe("calculatePreviewPlan", () => {
  it("keeps preview quantities independent of registered results", () => {
    const registered = calculateRegisteredPlans(true, [product], recipes)
    const preview = calculatePreviewPlan(
      true,
      { ...product, quantity: 7 },
      recipe,
    )
    expect(preview.error).toBeNull()
    expect(preview.plan?.materials[0].requiredQuantity).toBe(12)
    expect(registered.plans[0].materials[0].requiredQuantity).toBe(6)
  })

  it("preserves not-ready and absent-preview behavior and reports errors", () => {
    for (const result of [
      calculatePreviewPlan(false, product, recipe),
      calculatePreviewPlan(true, null, recipe),
      calculatePreviewPlan(true, product, undefined),
    ]) {
      expect(result).toEqual({ plan: null, error: null })
    }
    expect(
      calculatePreviewPlan(true, product, { ...recipe, pieces: 0 }),
    ).toEqual({
      plan: null,
      error: "プレビューのレシピ選択を計算できません。",
    })
    expect(calculatePreviewPlan(true, product, recipe).error).toBeNull()
  })
})
