import { describe, expect, it } from "vitest"
import { defaultRecipeContext } from "@/app/_component/Recipe/Recipe.context"
import { hasCraft } from "./hasCraft"

describe("hasCraft", () => {
  it("checks registration by recipeId, not itemId", () => {
    const recipes = [{ id: "recipe-A", value: defaultRecipeContext }]
    expect(hasCraft(recipes, "recipe-A")).toBe(true)
    expect(hasCraft(recipes, "recipe-B")).toBe(false)
    expect(hasCraft([], "recipe-A")).toBe(false)
  })
})
