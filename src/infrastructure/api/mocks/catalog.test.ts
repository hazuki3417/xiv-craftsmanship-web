import { describe, expect, it } from "vitest"
import { calculatePlan } from "@/domain/bom/calculate"
import { aggregateMaterials } from "@/domain/bom/aggregate"
import { aggregateCrafting } from "@/domain/bom/aggregateCrafting"
import { planningStorageKey } from "@/infrastructure/storage/browserPlanningStore"
import { validateRecipe } from "../validateRecipe"
import {
  boundaryProducts,
  compareCatalogNames,
  findMockRecipe,
  mockCatalog,
  searchMockCatalog,
} from "./catalog"

describe("mock API contract", () => {
  it("keeps all searchable recipes valid and restorable", () => {
    for (const raw of mockCatalog) {
      expect(raw.recipeId).toMatch(/^[0-9a-z]{11}$/)
      expect(raw.itemId).toMatch(/^[0-9a-z]{11}$/)
      expect(findMockRecipe(raw.recipeId)).toBe(raw)
      const recipe = validateRecipe(raw)
      const plan = calculatePlan({ recipe, requiredQuantity: 5 })
      expect(
        aggregateCrafting([plan], { [recipe.recipeId]: recipe }).length,
      ).toBeGreaterThan(0)
      expect(aggregateMaterials([plan]).length).toBeGreaterThan(0)
    }
  })
  it("searches by name, sorts exact matches and returns distinct recipes", () => {
    const result = searchMockCatalog(" コバルトインゴット ")
    expect(result.items.map((row) => row.job)).toEqual(["鍛冶師", "甲冑師"])
    expect(new Set(result.items.map((row) => row.recipeId)).size).toBe(2)
    expect(new Set(result.items.map((row) => row.itemId)).size).toBe(1)
    expect(result.hasMore).toBe(false)
  })
  it("uses UTF-8 byte ordering rather than locale collation", () => {
    const names = ["😀", "Ａ", "ア", "あ", "a", "A", "ｱ", "𠀀"]
    expect(names.sort(compareCatalogNames)).toEqual([
      "A",
      "a",
      "あ",
      "ア",
      "Ａ",
      "ｱ",
      "😀",
      "𠀀",
    ])
    expect(searchMockCatalog("コバルト").items.map((row) => row.name)).toEqual([
      "コバルトインゴット",
      "コバルトインゴット",
      "コバルトガントレット",
      "コバルトキュイラス",
      "コバルトハンマー",
      "コバルトプレート",
    ])
    expect(searchMockCatalog("こばると").items).toEqual([])
    expect(searchMockCatalog("%").items).toEqual([])
    expect(searchMockCatalog("_").items).toEqual([])
  })
  it("limits after matching and handles empty results", () => {
    expect(searchMockCatalog("検証用").items).toHaveLength(50)
    expect(searchMockCatalog("検証用").hasMore).toBe(true)
    expect(searchMockCatalog("存在しない名称")).toEqual({
      items: [],
      hasMore: false,
    })
    expect(findMockRecipe("missing")).toBeUndefined()
  })
  it("provides long names, 80 distinct intermediates, deep dependencies and safe large quantities", () => {
    const recipes = boundaryProducts.map(validateRecipe)
    const plans = recipes.map((recipe) =>
      calculatePlan({ recipe, requiredQuantity: 999 }),
    )
    const rows = aggregateCrafting(
      plans,
      Object.fromEntries(recipes.map((recipe) => [recipe.recipeId, recipe])),
    )
    const materials = aggregateMaterials(plans)
    expect(new Set(mockCatalog.map((recipe) => recipe.recipeId)).size).toBe(
      mockCatalog.length,
    )
    expect(rows).toHaveLength(94)
    expect(materials.length).toBeGreaterThan(160)
    expect(Math.max(...rows.map((row) => row.stage))).toBe(11)
    expect(Math.max(...materials.map((row) => row.quantity))).toBeGreaterThan(
      1000000,
    )
    expect(rows.some((row) => row.itemName.length > 35)).toBe(true)
    expect(searchMockCatalog("境界大量素材").items).toHaveLength(1)
  })
  it("does not reuse real browser planning storage", () => {
    expect(planningStorageKey(false)).toBe("xiv-craftsmanship:planning:v1")
    expect(planningStorageKey(true)).not.toBe(planningStorageKey(false))
  })
})
