import { describe, expect, it } from "vitest"
import { defaultRecipeContext } from "@/app/_component/Recipe/Recipe.context"
import { removeCraft } from "./removeCraft"

describe("removeCraft", () => {
  it("removes only the selected recipe and does not mutate the original array", () => {
    const a = { id: "recipe-A", value: defaultRecipeContext }
    const b = { id: "recipe-B", value: defaultRecipeContext }
    const recipes = [a, b]
    expect(removeCraft(recipes, "recipe-A")).toEqual([b])
    expect(recipes).toEqual([a, b])
    expect(removeCraft(recipes, "missing")).toBe(recipes)
  })
})
