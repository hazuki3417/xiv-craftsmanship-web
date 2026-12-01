import { describe, expect, it } from "vitest"
import { defaultRecipeContext } from "@/app/_component/Recipe/Recipe.context"
import type { RecipeData } from "@/app/_component/MaterialManagerProvider/MaterialManagerProvider.context"
import type { Node, NodeType } from "@/hooks/useMaterialTree"
import { getCraftMaterialNodes } from "./getCraftMaterialNodes"

describe("getCraftMaterialNodes", () => {
  it("skips finished roots while retaining separate occurrences from each recipe", () => {
    const node = (itemId: string, nodeType: NodeType, quantity: number): Node => ({
      id: itemId,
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
    const recipes: RecipeData[] = ["recipe-A", "recipe-B"].map((id) => ({
      id,
      value: {
        ...defaultRecipeContext,
        nodes: [node("finished", "root", 1), node("shared-material", "leaf", 5)],
      },
    }))
    const materials = getCraftMaterialNodes(recipes)
    expect(materials.map(({ itemId, quantity }) => [itemId, quantity])).toEqual([
      ["shared-material", 5],
      ["shared-material", 5],
    ])
    expect(recipes[0].value.nodes).toHaveLength(2)
    expect(getCraftMaterialNodes([])).toEqual([])
  })
})
