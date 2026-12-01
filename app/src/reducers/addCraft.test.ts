import { describe, expect, it } from "vitest"
import { defaultRecipeContext } from "@/app/_component/Recipe/Recipe.context"
import { addCraft } from "./addCraft"

describe("addCraft", () => {
  it("rejects duplicate recipeId without changing the previous registration", () => {
    const original = { ...defaultRecipeContext, quantity: { count: 2 } }
    const recipes = addCraft([], "recipe-A", original)
    expect(addCraft(recipes, "recipe-A", { ...original, quantity: { count: 999 } })).toBe(recipes)
    expect(recipes[0].value.quantity.count).toBe(2)
  })

  it("allows separate recipes for the same finished item", () => {
    const recipes = addCraft(addCraft([], "recipe-A", defaultRecipeContext), "recipe-B", defaultRecipeContext)
    expect(recipes.map(({ id }) => id)).toEqual(["recipe-A", "recipe-B"])
  })
})
