import { describe, expect, it } from "vitest"
import { defaultRecipeContext } from "@/app/_component/Recipe/Recipe.context"
import { updateCraft } from "./updateCraft"

describe("updateCraft", () => {
  it("updates one recipe without mutating the prior state or other registrations", () => {
    const a = { id: "recipe-A", value: { ...defaultRecipeContext, quantity: { count: 2 } } }
    const b = { id: "recipe-B", value: { ...defaultRecipeContext, quantity: { count: 3 } } }
    const recipes = [a, b]
    const updated = updateCraft(recipes, "recipe-A", (value) => ({
      ...value, quantity: { count: 4 },
    }))
    expect(updated).not.toBe(recipes)
    expect(updated[0].value.quantity.count).toBe(4)
    expect(updated[1]).toBe(b)
    expect(recipes[0].value.quantity.count).toBe(2)
  })

  it("does not run an update on a missing recipe and preserves no-op references", () => {
    const recipes = [{ id: "recipe-A", value: defaultRecipeContext }]
    expect(updateCraft(recipes, "missing", () => { throw new Error("unexpected") })).toBe(recipes)
    expect(updateCraft(recipes, "recipe-A", (value) => value)).toBe(recipes)
  })
})
