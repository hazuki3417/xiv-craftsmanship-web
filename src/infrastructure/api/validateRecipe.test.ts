import { describe, expect, it } from "vitest";
import { classifyMaterial } from "@/domain/bom/classify";
import { sampleRecipe } from "./fixtures/sampleRecipe.fixture";
import { RecipeContractError, validateRecipe } from "./validateRecipe";

interface MutableRecipe {
  recipeId: string;
  itemId: string;
  job: string;
  pieces: number;
  materials: MutableMaterial[];
}
interface MutableMaterial {
  itemId: string;
  itemName: string;
  quantity: number;
  type: string;
  isCraftable?: boolean;
  isCrystal?: boolean;
  recipes: MutableRecipe[];
}
const clone = (): MutableRecipe => structuredClone(sampleRecipe) as unknown as MutableRecipe;

describe("future recipe contract boundary", () => {
  it("accepts nested intermediate, terminal, and crystal materials", () => {
    const recipe = validateRecipe(clone());
    expect(recipe.materials.map(classifyMaterial)).toEqual(["intermediate", "crystal"]);
    expect(classifyMaterial(recipe.materials[0].recipes[0].materials[0])).toBe("leaf");
  });

  it.each(["isCraftable", "isCrystal"] as const)(
    "rejects missing %s rather than guessing from recipe candidates",
    (attribute) => {
      const input = clone();
      delete input.materials[0][attribute];
      expect(() => validateRecipe(input)).toThrow(RecipeContractError);
    },
  );

  it("rejects contradictory crystal usage", () => {
    const input = clone();
    input.materials[1].isCrystal = false;
    expect(() => validateRecipe(input)).toThrow(RecipeContractError);
  });

  it("rejects craftable materials with no recipe candidates", () => {
    const input = clone();
    input.materials[0].recipes = [];
    expect(() => validateRecipe(input)).toThrow(RecipeContractError);
  });

  it("rejects noncraftable materials with candidate recipes", () => {
    const input = clone();
    input.materials[0].isCraftable = false;
    expect(() => validateRecipe(input)).toThrow(RecipeContractError);
  });

  it("rejects a recipe candidate for another output item", () => {
    const input = clone();
    input.materials[0].recipes[0].itemId = "another-item";
    expect(() => validateRecipe(input)).toThrow(RecipeContractError);
  });

  it("rejects invalid quantities and production batch sizes", () => {
    const quantity = clone();
    quantity.materials[0].quantity = 0;
    expect(() => validateRecipe(quantity)).toThrow(RecipeContractError);
    const pieces = clone();
    pieces.materials[0].recipes[0].pieces = 0;
    expect(() => validateRecipe(pieces)).toThrow(RecipeContractError);
  });

  it("does not mutate an API payload during validation", () => {
    const input = clone();
    const before = structuredClone(input);
    validateRecipe(input);
    expect(input).toEqual(before);
  });
});
