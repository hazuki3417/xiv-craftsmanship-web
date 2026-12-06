import { classifyMaterial } from "@/domain/bom/classify";
import type { Material, MaterialUsage, Recipe } from "@/domain/bom/model";

/**
 * Validate the agreed future GET /recipe/{recipeId} contract at the boundary.
 * This accepts unknown JSON, not the generated client type: that type is still
 * based on the old API and does not declare the mandatory classification flags.
 */
export class RecipeContractError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RecipeContractError";
  }
}

const objectAt = (input: unknown, path: string): Record<string, unknown> => {
  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    throw new RecipeContractError(`Expected object at ${path}`);
  }
  return input as Record<string, unknown>;
};

const stringAt = (input: unknown, path: string): string => {
  if (typeof input !== "string" || input.length === 0) {
    throw new RecipeContractError(`Expected nonempty string at ${path}`);
  }
  return input;
};

const positiveIntegerAt = (input: unknown, path: string): number => {
  if (typeof input !== "number" || !Number.isSafeInteger(input) || input <= 0) {
    throw new RecipeContractError(`Expected positive safe integer at ${path}`);
  }
  return input;
};

const arrayAt = (input: unknown, path: string): unknown[] => {
  if (!Array.isArray(input)) throw new RecipeContractError(`Expected array at ${path}`);
  return input;
};

const MAX_NESTING = 100;

const parseRecipe = (input: unknown, path: string, depth: number): Recipe => {
  if (depth > MAX_NESTING) throw new RecipeContractError(`Excessive nesting at ${path}`);
  const value = objectAt(input, path);
  return {
    recipeId: stringAt(value.recipeId, `${path}.recipeId`),
    itemId: stringAt(value.itemId, `${path}.itemId`),
    job: stringAt(value.job, `${path}.job`),
    ...(value.itemName !== undefined ? { itemName: stringAt(value.itemName, `${path}.itemName`) } : {}),
    ...(value.craftLevel !== undefined ? { craftLevel: positiveIntegerAt(value.craftLevel, `${path}.craftLevel`) } : {}),
    pieces: positiveIntegerAt(value.pieces, `${path}.pieces`),
    materials: arrayAt(value.materials, `${path}.materials`)
      .map((child, index) => parseMaterial(child, `${path}.materials[${index}]`, depth + 1)),
  };
};

const parseMaterial = (input: unknown, path: string, depth: number): Material => {
  const value = objectAt(input, path);
  if (typeof value.isCraftable !== "boolean" || typeof value.isCrystal !== "boolean") {
    throw new RecipeContractError(`Missing or invalid classification flags at ${path}`);
  }
  if (value.type !== "material" && value.type !== "crystal") {
    throw new RecipeContractError(`Invalid material usage at ${path}.type`);
  }
  const material: Material = {
    itemId: stringAt(value.itemId, `${path}.itemId`),
    itemName: stringAt(value.itemName, `${path}.itemName`),
    quantity: positiveIntegerAt(value.quantity, `${path}.quantity`),
    usage: value.type as MaterialUsage,
    isCraftable: value.isCraftable,
    isCrystal: value.isCrystal,
    recipes: arrayAt(value.recipes, `${path}.recipes`)
      .map((recipe, index) => parseRecipe(recipe, `${path}.recipes[${index}]`, depth + 1)),
  };
  try {
    classifyMaterial(material);
  } catch (error) {
    throw new RecipeContractError(`Invalid classification at ${path}: ${String(error)}`);
  }
  for (const recipe of material.recipes) {
    if (recipe.itemId !== material.itemId) {
      throw new RecipeContractError(`Candidate recipe output does not match ${path}.itemId`);
    }
  }
  return material;
};

export const validateRecipe = (data: unknown): Recipe => parseRecipe(data, "recipe", 0);
