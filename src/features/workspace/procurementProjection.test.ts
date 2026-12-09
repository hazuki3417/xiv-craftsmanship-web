import { describe, expect, it } from "vitest"
import type { CalculatedPlan } from "@/domain/bom/calculate"
import { planningReducer } from "@/application/planning/reducer"
import { emptyPlanningState } from "@/domain/planning/model"
import {
  nextProcurementResetNotice,
  projectProcurement,
} from "./procurementProjection"

const plan: CalculatedPlan = {
  recipeId: "product",
  requiredQuantity: 1,
  craftingRounds: 1,
  materials: [
    {
      itemId: "part",
      itemName: "中間素材",
      category: "intermediate",
      requiredQuantity: 2,
      children: [
        {
          itemId: "ore",
          itemName: "鉱石",
          category: "leaf",
          requiredQuantity: 3,
          children: [],
        },
      ],
    },
  ],
}

describe("projectProcurement", () => {
  it("aggregates registered plans and expanded occurrences", () => {
    expect(
      projectProcurement([plan, { ...plan, recipeId: "other" }], 2),
    ).toEqual({
      materials: [
        {
          itemId: "part",
          itemName: "中間素材",
          category: "intermediate",
          quantity: 4,
        },
        { itemId: "ore", itemName: "鉱石", category: "leaf", quantity: 6 },
      ],
    })
    expect(projectProcurement([], 0)).toEqual({ materials: [] })
  })
  it("rejects partial plans and conflicting metadata", () => {
    expect(projectProcurement([plan], 2)).toMatchObject({
      materials: [],
      error: expect.any(String),
    })
    const conflicting = {
      ...plan,
      recipeId: "other",
      materials: [{ ...plan.materials[0], itemName: "別名" }],
    }
    expect(projectProcurement([plan, conflicting], 2)).toMatchObject({
      materials: [],
      error: expect.any(String),
    })
  })
})

describe("nextProcurementResetNotice", () => {
  const product = { recipeId: "product", quantity: 1, selectedRecipeIds: {} }
  const state = {
    ...emptyPlanningState(),
    registered: [product],
    acquiredItemIds: ["ore"],
  }
  it("notifies when a real plan change clears existing progress", () => {
    const unchanged = planningReducer(state, {
      type: "setRegisteredQuantity",
      recipeId: "product",
      quantity: 1,
    })
    expect(nextProcurementResetNotice(state, unchanged, false)).toBe(false)
    const changed = planningReducer(state, {
      type: "setRegisteredQuantity",
      recipeId: "product",
      quantity: 2,
    })
    expect(nextProcurementResetNotice(state, changed, false)).toBe(true)
    const again = planningReducer(changed, {
      type: "setRegisteredQuantity",
      recipeId: "product",
      quantity: 3,
    })
    expect(nextProcurementResetNotice(changed, again, true)).toBe(true)
    expect(nextProcurementResetNotice(changed, again, false)).toBe(false)
    const checked = planningReducer(again, {
      type: "toggleAcquired",
      itemId: "ore",
      availableItemIds: ["ore"],
    })
    expect(nextProcurementResetNotice(again, checked, true)).toBe(false)
  })
  it("does not notify or clear notice for preview edits and no-op actions", () => {
    const preview = planningReducer(state, {
      type: "openPreview",
      product: { ...product, recipeId: "preview" },
    })
    expect(nextProcurementResetNotice(state, preview, false)).toBe(false)
    expect(nextProcurementResetNotice(state, preview, true)).toBe(true)
    expect(nextProcurementResetNotice(state, state, true)).toBe(true)
  })
})
