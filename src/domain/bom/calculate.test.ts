import { describe, expect, it } from "vitest"
import { sampleRecipe } from "@/infrastructure/api/fixtures/sampleRecipe.fixture"
import { validateRecipe } from "@/infrastructure/api/validateRecipe"
import { aggregateMaterials } from "./aggregate"
import { BomCalculationError, calculatePlan } from "./calculate"
import type { Material, Recipe } from "./model"

const leaf = (id: string, quantity: number): Material => ({
  itemId: id,
  itemName: id,
  quantity,
  usage: "material",
  isCraftable: false,
  isCrystal: false,
  recipes: [],
})
const craftable = (
  id: string,
  quantity: number,
  recipes: Recipe[],
): Material => ({
  itemId: id,
  itemName: id,
  quantity,
  usage: "material",
  isCraftable: true,
  isCrystal: false,
  recipes,
})
const recipe = (
  id: string,
  itemId: string,
  pieces: number,
  materials: Material[],
): Recipe => ({
  recipeId: id,
  itemId,
  job: "craft",
  pieces,
  materials,
})
const quantityFor = (plans: ReturnType<typeof calculatePlan>[], id: string) =>
  aggregateMaterials(plans).find((row) => row.itemId === id)?.quantity

describe("calculatePlan", () => {
  it("rounds finished-product crafting rounds (T-001/T-024)", () => {
    const root = recipe("A", "A", 3, [leaf("M", 2)])
    expect(
      quantityFor([calculatePlan({ recipe: root, requiredQuantity: 5 })], "M"),
    ).toBe(4)
    expect(
      [1, 2, 3, 4, 5, 6, 7].map((n) =>
        quantityFor(
          [calculatePlan({ recipe: root, requiredQuantity: n })],
          "M",
        ),
      ),
    ).toEqual([2, 2, 2, 4, 4, 4, 6])
  })

  it("rounds each intermediate occurrence without changing the intermediate requirement (T-002)", () => {
    const part = recipe("X-recipe", "X", 3, [leaf("Y", 2)])
    const root = recipe("A", "A", 1, [craftable("X", 5, [part])])
    const plan = calculatePlan({ recipe: root, requiredQuantity: 1 })
    expect(plan.materials[0].requiredQuantity).toBe(5)
    expect(quantityFor([plan], "Y")).toBe(4)
  })

  it("rounds independently across registered products (T-003)", () => {
    const part = recipe("X-recipe", "X", 3, [leaf("Y", 5)])
    const a = recipe("A", "A", 1, [craftable("X", 1, [part])])
    const b = recipe("B", "B", 1, [craftable("X", 1, [part])])
    const rows = [
      calculatePlan({ recipe: a, requiredQuantity: 1 }),
      calculatePlan({ recipe: b, requiredQuantity: 1 }),
    ]
    expect(quantityFor(rows, "X")).toBe(2)
    expect(quantityFor(rows, "Y")).toBe(10)
  })

  it("rounds independently across two occurrences in one product (T-012)", () => {
    const part = recipe("X-recipe", "X", 3, [leaf("Y", 5)])
    const route1 = recipe("path1", "P", 1, [craftable("X", 1, [part])])
    const route2 = recipe("path2", "Q", 1, [craftable("X", 1, [part])])
    const root = recipe("A", "A", 1, [
      craftable("P", 1, [route1]),
      craftable("Q", 1, [route2]),
    ])
    expect(
      quantityFor([calculatePlan({ recipe: root, requiredQuantity: 1 })], "Y"),
    ).toBe(10)
  })

  it("uses lowest recipeId by default, and explicit choices scoped to registration", () => {
    const x1 = recipe("a", "X", 1, [leaf("Y", 2)])
    const x2 = recipe("z", "X", 1, [leaf("Y", 7)])
    const root = recipe("A", "A", 1, [craftable("X", 1, [x2, x1])])
    expect(
      quantityFor([calculatePlan({ recipe: root, requiredQuantity: 1 })], "Y"),
    ).toBe(2)
    expect(
      quantityFor(
        [
          calculatePlan({
            recipe: root,
            requiredQuantity: 1,
            selectedRecipeIds: { X: "z" },
          }),
        ],
        "Y",
      ),
    ).toBe(7)
    expect(
      quantityFor([calculatePlan({ recipe: root, requiredQuantity: 1 })], "Y"),
    ).toBe(2)
    expect(() =>
      calculatePlan({
        recipe: root,
        requiredQuantity: 1,
        selectedRecipeIds: { X: "missing" },
      }),
    ).toThrow(BomCalculationError)
  })

  it("does not choose a different default recipe in a later occurrence of the same item", () => {
    const a = recipe("a", "X", 1, [leaf("Y", 1)])
    const z = recipe("z", "X", 1, [leaf("Y", 2)])
    const root = recipe("A", "A", 1, [
      craftable("X", 1, [a, z]),
      craftable("X", 1, [z]),
    ])
    expect(() => calculatePlan({ recipe: root, requiredQuantity: 1 })).toThrow(
      BomCalculationError,
    )
  })

  it("rejects an explicit shared selection missing at another occurrence (T-053)", () => {
    const x1 = recipe("x1", "X", 1, [leaf("Y", 1)])
    const x2 = recipe("x2", "X", 1, [leaf("Y", 2)])
    const root = recipe("A", "A", 1, [
      craftable("X", 1, [x1, x2]),
      craftable("X", 1, [x1]),
    ])
    expect(() =>
      calculatePlan({
        recipe: root,
        requiredQuantity: 1,
        selectedRecipeIds: { X: "x2" },
      }),
    ).toThrow(BomCalculationError)
  })

  it("rejects cycles on the current ancestry, without excluding reused items on other branches", () => {
    const selfCycle = recipe("X", "X", 1, [])
    // A deliberately cyclic test graph; ordinary validated API JSON is acyclic.
    const nested = craftable("X", 1, [selfCycle])
    ;(selfCycle.materials as Material[]).push(nested)
    const root = recipe("A", "A", 1, [nested])
    expect(() => calculatePlan({ recipe: root, requiredQuantity: 1 })).toThrow(
      BomCalculationError,
    )
  })

  it("supports new contract fixtures and includes crystals (but excludes product root)", () => {
    const root = validateRecipe(sampleRecipe)
    const plan = calculatePlan({ recipe: root, requiredQuantity: 3 })
    const items = aggregateMaterials([plan])
    expect(items.map((x) => [x.itemId, x.quantity, x.category])).toEqual([
      ["crafted-part", 6, "intermediate"],
      ["raw-part", 4, "leaf"],
      ["fire-crystal", 8, "crystal"],
    ])
    expect(items.some((x) => x.itemId === "finished-item")).toBe(false)
  })

  it("enforces finished quantity 1..999 and safe aggregate counts", () => {
    const root = recipe("A", "A", 1, [leaf("M", 2)])
    expect(() => calculatePlan({ recipe: root, requiredQuantity: 0 })).toThrow(
      BomCalculationError,
    )
    expect(() =>
      calculatePlan({ recipe: root, requiredQuantity: 1000 }),
    ).toThrow(BomCalculationError)
    const huge = recipe("huge", "A", 1, [leaf("M", Number.MAX_SAFE_INTEGER)])
    expect(() => calculatePlan({ recipe: huge, requiredQuantity: 2 })).toThrow(
      BomCalculationError,
    )
  })

  it("does not mutate the domain recipe or its candidates", () => {
    const root = validateRecipe(sampleRecipe)
    const snapshot = structuredClone(root)
    calculatePlan({ recipe: root, requiredQuantity: 4 })
    expect(root).toEqual(snapshot)
  })
})
