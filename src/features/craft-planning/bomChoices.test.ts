import { describe, expect, it } from "vitest";
import { calculatePlan } from "@/domain/bom/calculate";
import { demoRecipe } from "@/infrastructure/api/recipeGateway";

describe("planning UI domain integration", () => {
  it("renders demo paths with exact per-route quantity requirements", () => {
    const recipe = demoRecipe();
    const plan = calculatePlan({ recipe, requiredQuantity: 3 });
    expect(plan.craftingRounds).toBe(2);
    expect(plan.materials.map((m) => [m.itemId, m.requiredQuantity])).toEqual([
      ["crafted-part", 6],
      ["fire-crystal", 8],
    ]);
    expect(plan.materials[0].children.map((m) => [m.itemId, m.requiredQuantity]))
      .toEqual([["raw-part", 4]]);
  });

  it("rejects selecting a recipe not offered by the current item", () => {
    const recipe = demoRecipe();
    expect(() => calculatePlan({
      recipe, requiredQuantity: 1, selectedRecipeIds: { "crafted-part": "other" },
    })).toThrow();
  });
});
