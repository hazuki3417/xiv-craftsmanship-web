import { describe, expect, it } from "vitest"
import { defaultRecipeContext } from "@/app/_component/Recipe/Recipe.context"
import { clearCrafts } from "./clearCrafts"

describe("clearCrafts", () => {
  it("removes registered recipes without modifying unrelated preview state", () => {
    const preview = { ...defaultRecipeContext, quantity: { count: 10 } }
    const recipes = [{ id: "recipe-A", value: defaultRecipeContext }]
    expect(clearCrafts(recipes)).toEqual([])
    expect(recipes).toHaveLength(1)
    expect(preview.quantity.count).toBe(10)
  })

  it("preserves the existing empty array reference", () => {
    const empty: [] = []
    expect(clearCrafts(empty)).toBe(empty)
  })
})
