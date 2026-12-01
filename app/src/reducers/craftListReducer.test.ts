import { describe, expect, it, vi } from "vitest"
import { defaultRecipeContext } from "@/app/_component/Recipe/Recipe.context"
import type { RecipeData } from "@/app/_component/MaterialManagerProvider/MaterialManagerProvider.context"
import { craftListReducer } from "./craftListReducer"

describe("craftListReducer", () => {
  it("registers by recipeId, keeping different recipes for the same item separate", () => {
    const value = { ...defaultRecipeContext, quantity: { count: 2 } }
    const first = craftListReducer([], { type: "add", id: "recipe-A", create: () => value })
    const second = craftListReducer(first, { type: "add", id: "recipe-B", create: () => value })

    expect(second.map(({ id }) => id)).toEqual(["recipe-A", "recipe-B"])
    expect(first).toHaveLength(1)
  })

  it("ignores a duplicate without calling create or replacing saved quantity", () => {
    const original = { ...defaultRecipeContext, quantity: { count: 4 } }
    const initial: RecipeData[] = [{ id: "recipe-A", value: original }]
    const create = vi.fn(() => ({ ...original, quantity: { count: 999 } }))
    const next = craftListReducer(initial, { type: "add", id: "recipe-A", create })

    expect(next).toBe(initial)
    expect(create).not.toHaveBeenCalled()
    expect(initial[0].value.quantity.count).toBe(4)
  })

  it("updates only the requested recipe without mutating the previous state", () => {
    const a = { id: "recipe-A", value: { ...defaultRecipeContext, quantity: { count: 2 } } }
    const b = { id: "recipe-B", value: { ...defaultRecipeContext, quantity: { count: 3 } } }
    const state = [a, b]
    const next = craftListReducer(state, {
      type: "update",
      id: "recipe-A",
      update: (value) => ({ ...value, quantity: { count: 8 } }),
    })

    expect(next).not.toBe(state)
    expect(next[0]).not.toBe(a)
    expect(next[0].value.quantity.count).toBe(8)
    expect(next[1]).toBe(b)
    expect(state[0].value.quantity.count).toBe(2)
    expect(state[1].value.quantity.count).toBe(3)
  })

  it("preserves identity on missing updates and no-op updates", () => {
    const state = [{ id: "recipe-A", value: defaultRecipeContext }]
    const missing = vi.fn(() => defaultRecipeContext)
    expect(craftListReducer(state, { type: "update", id: "missing", update: missing })).toBe(state)
    expect(missing).not.toHaveBeenCalled()
    expect(craftListReducer(state, { type: "update", id: "recipe-A", update: (value) => value })).toBe(state)
  })

  it("removes the matching recipe only and ignores missing removal", () => {
    const a = { id: "recipe-A", value: defaultRecipeContext }
    const b = { id: "recipe-B", value: defaultRecipeContext }
    const state = [a, b]

    expect(craftListReducer(state, { type: "remove", id: "recipe-A" })).toEqual([b])
    expect(craftListReducer(state, { type: "remove", id: "missing" })).toBe(state)
    expect(state).toEqual([a, b])
  })

  it("clears registrations without modifying separate preview state", () => {
    const preview = { ...defaultRecipeContext, quantity: { count: 25 } }
    const state = [{ id: "recipe-A", value: defaultRecipeContext }]
    const empty = craftListReducer(state, { type: "clear" })

    expect(empty).toEqual([])
    expect(state).toHaveLength(1)
    expect(preview.quantity.count).toBe(25)
    expect(craftListReducer(empty, { type: "clear" })).toBe(empty)
  })
})
