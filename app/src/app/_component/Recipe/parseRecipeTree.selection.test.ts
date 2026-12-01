import { describe, expect, it } from "vitest";
import type { Recipe } from "@/openapi";
import type { Node } from "@/hooks";
import { Depth } from "@/lib";
import { parseRecipeTree } from "./parseRecipeTree";

const leaf = (itemId: string): Recipe["materials"][number] => ({
  itemId,
  itemName: itemId,
  quantity: 1,
  type: "material",
  recipes: [],
});

const makeRecipe = (recipeId: string, materialId: string): Recipe => ({
  recipeId,
  itemId: "intermediate",
  job: "鍛冶師",
  pieces: 1,
  materials: [leaf(materialId)],
});

const recipe: Recipe = {
  recipeId: "finished-recipe",
  itemId: "finished",
  job: "鍛冶師",
  pieces: 1,
  materials: [
    {
      ...leaf("intermediate"),
      recipes: [
        makeRecipe("z-recipe", "Z-material"),
        makeRecipe("a-recipe", "A-material"),
      ],
    },
    {
      ...leaf("intermediate"),
      recipes: [
        makeRecipe("z-recipe", "Z-material"),
        makeRecipe("a-recipe", "A-material"),
      ],
    },
  ],
};

const root: Node = {
  id: "root",
  type: "childNode",
  position: { x: 0, y: 0 },
  data: {
    nodeType: "root",
    itemId: "finished",
    itemName: "finished",
    itemType: "material",
    pieces: 1,
    quantity: 1,
    unit: 1,
    source: "",
    depth: { x: 0, y: 0 },
  },
};

const expand = (selectedRecipes: Readonly<Record<string, string>> = {}) =>
  parseRecipeTree(recipe, root, { x: new Depth(), y: new Depth() }, selectedRecipes);

describe("intermediate recipe selection", () => {
  it("uses the lowest recipeId regardless of API array order", () => {
    const result = expand();
    expect(result.nodes.filter((node) => node.data.nodeType === "leaf").map((node) => node.data.itemId))
      .toEqual(["A-material", "A-material"]);
  });

  it("applies the same selected recipe to all occurrences of an item", () => {
    const result = expand({ intermediate: "z-recipe" });
    expect(result.nodes.filter((node) => node.data.nodeType === "leaf").map((node) => node.data.itemId))
      .toEqual(["Z-material", "Z-material"]);
  });

  it("rejects saved recipe choices that no longer exist", () => {
    expect(() => expand({ intermediate: "removed-recipe" }))
      .toThrow("Unavailable recipe removed-recipe for item intermediate");
  });

  it("does not reorder API-provided recipe candidates", () => {
    expand();
    expect(recipe.materials[0].recipes.map((candidate) => candidate.recipeId))
      .toEqual(["z-recipe", "a-recipe"]);
  });
});
