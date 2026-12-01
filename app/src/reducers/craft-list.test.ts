import { describe, expect, it } from "vitest"
import type { RecipeData } from "@/app/_component/MaterialManagerProvider/MaterialManagerProvider.context"
import type { RecipeContextValue } from "@/app/_component/Recipe/Recipe.context"
import type { Node, NodeType } from "@/hooks/useMaterialTree"
import { addCraft } from "./craft-list/addCraft"
import { clearCrafts } from "./craft-list/clearCrafts"
import { getCraftMaterialNodes } from "./craft-list/getCraftMaterialNodes"
import { hasCraft } from "./craft-list/hasCraft"
import { removeCraft } from "./craft-list/removeCraft"
import { updateCraft } from "./craft-list/updateCraft"

const makeNode = (
  itemId: string,
  nodeType: NodeType,
  quantity: number,
): Node => ({
  id: `${itemId}-${nodeType}`,
  type: "childNode",
  position: { x: 0, y: 0 },
  data: {
    itemId,
    itemName: itemId,
    itemType: "material",
    nodeType,
    pieces: 1,
    unit: 1,
    quantity,
    source: "",
    depth: { x: nodeType === "root" ? 0 : 1, y: 0 },
  },
})

const makeValue = (
  recipeId: string,
  count: number,
  materialCount: number,
): RecipeContextValue => ({
  spec: {
    recipeId,
    itemId: "same-finished-item",
    name: recipeId,
    pieces: 1,
    job: "鍛冶師",
    craftLevel: 1,
    itemLevel: 1,
  },
  tree: null,
  quantity: { count },
  nodes: [
    makeNode("same-finished-item", "root", count),
    makeNode("shared-material", "leaf", materialCount),
  ],
  edges: [],
})

const entry = (id: string, count: number, materials: number): RecipeData => ({
  id,
  value: makeValue(id, count, materials),
})

describe("craft list state operations", () => {
  it("registers by recipeId, not finished-item ID, and refuses duplicate registrations", () => {
    const first = entry("recipe-A", 2, 6)
    const list = addCraft([], first.id, first.value)
    expect(hasCraft(list, "recipe-A")).toBe(true)
    expect(addCraft(list, first.id, makeValue("recipe-A", 999, 999))).toBe(list)
    expect(list[0].value.quantity.count).toBe(2)

    const second = addCraft(list, "recipe-B", makeValue("recipe-B", 3, 9))
    expect(second.map(({ id }) => id)).toEqual(["recipe-A", "recipe-B"])
    expect(list).toHaveLength(1)
  })

  it("updates only the intended recipe without mutating previous snapshots", () => {
    const first = entry("recipe-A", 2, 6)
    const second = entry("recipe-B", 3, 9)
    const before = [first, second]
    const updated = updateCraft(before, "recipe-A", (value) => ({
      ...value,
      quantity: { count: 4 },
      nodes: [value.nodes[0], { ...value.nodes[1], data: { ...value.nodes[1].data, quantity: 12 } }],
    }))

    expect(updated).not.toBe(before)
    expect(updated[0].value.quantity.count).toBe(4)
    expect(updated[1]).toBe(second)
    expect(before[0].value.quantity.count).toBe(2)
    expect(before[0].value.nodes[1].data.quantity).toBe(6)
    expect(getCraftMaterialNodes(updated).map((node) => node.quantity)).toEqual([12, 9])
    expect(updateCraft(before, "missing", () => { throw new Error("must not call") })).toBe(before)
    expect(updateCraft(before, "recipe-A", (value) => value)).toBe(before)
  })

  it("removes only the selected recipe and leaves absent removal unchanged", () => {
    const first = entry("recipe-A", 1, 5)
    const second = entry("recipe-B", 1, 5)
    const before = [first, second]
    expect(removeCraft(before, "missing")).toBe(before)
    expect(removeCraft(before, "recipe-A")).toEqual([second])
    expect(before).toHaveLength(2)
  })

  it("clears all registrations while keeping independent preview state outside the list", () => {
    const before = [entry("recipe-A", 1, 5)]
    const preview = makeValue("preview", 10, 50)
    expect(clearCrafts(before)).toEqual([])
    expect(before).toHaveLength(1)
    expect(preview.quantity.count).toBe(10)
    const empty: RecipeData[] = []
    expect(clearCrafts(empty)).toBe(empty)
  })

  it("keeps BOM occurrences independent and excludes finished-product root nodes", () => {
    const a = entry("recipe-A", 1, 5)
    const b = entry("recipe-B", 1, 5)
    const materials = getCraftMaterialNodes([a, b])
    expect(materials.map(({ itemId, quantity }) => [itemId, quantity]))
      .toEqual([["shared-material", 5], ["shared-material", 5]])
    expect(getCraftMaterialNodes([])).toEqual([])
  })
})
