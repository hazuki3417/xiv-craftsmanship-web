import { describe, expect, it } from "vitest"
import { aggregateCrafting } from "./aggregateCrafting"
import { calculatePlan } from "./calculate"
import type { Material, Recipe } from "./model"

const leaf: Material = {
  itemId: "ore",
  itemName: "鉱石",
  quantity: 2,
  usage: "material",
  isCraftable: false,
  isCrystal: false,
  recipes: [],
}
const recipe = (
  id: string,
  itemId: string,
  pieces: number,
  materials: readonly Material[],
): Recipe => ({
  recipeId: id,
  itemId,
  itemName: itemId,
  job: "鍛冶師",
  craftLevel: 42,
  pieces,
  materials,
})
const part = recipe("part", "部品", 3, [leaf])
const material = (
  selected: Recipe,
  quantity: number,
  alternatives: readonly Recipe[] = [selected],
): Material => ({
  itemId: selected.itemId,
  itemName: selected.itemName ?? selected.itemId,
  quantity,
  usage: "material",
  isCraftable: true,
  isCrystal: false,
  recipes: alternatives,
})
const root = recipe("root", "完成品", 1, [material(part, 1), material(part, 1)])
const plan = (
  r: Recipe,
  quantity = 1,
  selectedRecipeIds: Readonly<Record<string, string>> = {},
) => calculatePlan({ recipe: r, requiredQuantity: quantity, selectedRecipeIds })
const aggregate = (
  roots: readonly Recipe[],
  quantities: readonly number[] = roots.map(() => 1),
) =>
  aggregateCrafting(
    roots.map((r, i) => plan(r, quantities[i])),
    Object.fromEntries(roots.map((r) => [r.recipeId, r])),
  )

describe("aggregateCrafting", () => {
  it("rounds each occurrence and each registration independently, excludes leaves", () => {
    const other = recipe("other", "別製品", 1, [material(part, 1)])
    const rows = aggregate([root, other])
    expect(rows.find((row) => row.recipeId === "part")).toMatchObject({
      rounds: 3,
      output: 9,
      stage: 1,
      roles: ["intermediate"],
    })
    expect(rows.find((row) => row.recipeId === "root")).toMatchObject({
      rounds: 1,
      output: 1,
      stage: 2,
      roles: ["product"],
    })
    expect(rows).toHaveLength(3)
  })
  it("merges root and intermediate roles and uses the longest dependency chain", () => {
    const plate = recipe("plate", "板", 2, [material(part, 4)])
    const armor = recipe("armor", "鎧", 1, [
      material(plate, 3),
      material(part, 1),
    ])
    const rows = aggregate([armor, part], [1, 4])
    expect(rows.find((row) => row.recipeId === "part")).toMatchObject({
      stage: 1,
      rounds: 6,
      output: 18,
      roles: ["product", "intermediate"],
    })
    expect(rows.find((row) => row.recipeId === "plate")).toMatchObject({
      stage: 2,
      rounds: 2,
      output: 4,
    })
    expect(rows.find((row) => row.recipeId === "armor")?.stage).toBe(3)
  })
  it("distinguishes selected alternative recipe IDs for the same item", () => {
    const alternate = { ...part, recipeId: "z-part", job: "甲冑師" }
    const a = recipe("a", "A", 1, [material(part, 4, [part, alternate])])
    const b = recipe("b", "B", 1, [material(part, 4, [part, alternate])])
    const rows = aggregateCrafting(
      [plan(a), plan(b, 1, { [part.itemId]: alternate.recipeId })],
      { a, b },
    )
    expect(
      rows
        .filter((row) => row.itemName === "部品")
        .map((row) => [row.recipeId, row.rounds]),
    ).toEqual([
      ["part", 2],
      ["z-part", 2],
    ])
  })
  it("rejects conflicting metadata, missing references and unsafe output", () => {
    const conflict = recipe("other", "別製品", 1, [
      material({ ...part, pieces: 2 }, 1),
    ])
    expect(() => aggregate([root, conflict])).toThrow()
    expect(() => aggregateCrafting([plan(root)], {})).toThrow()
    const huge = recipe("huge", "巨大", Number.MAX_SAFE_INTEGER, [])
    const a = recipe("a", "A", 1, [material(huge, 1)])
    const b = recipe("b", "B", 1, [material(huge, 1)])
    expect(() => aggregate([a, b])).toThrow()
  })
  it("rejects a cycle introduced only after merging selected dependencies", () => {
    const xLeaf = recipe("x", "X", 1, [])
    const yLeaf = recipe("y", "Y", 1, [])
    const x = { ...xLeaf, materials: [material(yLeaf, 1)] }
    const y = { ...yLeaf, materials: [material(xLeaf, 1)] }
    expect(() => aggregate([x, y])).toThrow()
  })
})
