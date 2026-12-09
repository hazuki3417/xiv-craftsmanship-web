import { classifyMaterial } from "./classify"
import type { ItemCategory, Material, Recipe } from "./model"

/** A recipeId is the unique registration key; selections are scoped to it. */
export interface PlannedRecipe {
  readonly recipe: Recipe
  readonly requiredQuantity: number
  /** All occurrences of the same intermediate item share this selection, within this registration only. */
  readonly selectedRecipeIds?: Readonly<Record<string, string>>
}

export interface BomOccurrence {
  readonly itemId: string
  readonly itemName: string
  readonly category: ItemCategory
  /** Quantity required at this occurrence, before the child's own crafting round-up. */
  readonly requiredQuantity: number
  readonly selectedRecipeId?: string
  readonly children: readonly BomOccurrence[]
}

export interface CalculatedPlan {
  readonly recipeId: string
  readonly requiredQuantity: number
  readonly craftingRounds: number
  readonly materials: readonly BomOccurrence[]
}

export class BomCalculationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "BomCalculationError"
  }
}

const positive = (value: number, description: string): void => {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new BomCalculationError(
      `Expected a positive safe integer for ${description}`,
    )
  }
}
const safeMultiply = (a: number, b: number): number => {
  const result = a * b
  if (!Number.isSafeInteger(result)) {
    throw new BomCalculationError("BOM quantity exceeds safe integer range")
  }
  return result
}

const chooseRecipe = (
  material: Material,
  selections: Readonly<Record<string, string>>,
): Recipe => {
  const requested = selections[material.itemId]
  const selected =
    requested === undefined
      ? material.recipes.reduce<Recipe | undefined>(
          (lowest, candidate) =>
            lowest === undefined || candidate.recipeId < lowest.recipeId
              ? candidate
              : lowest,
          undefined,
        )
      : material.recipes.find((candidate) => candidate.recipeId === requested)
  if (selected === undefined || selected.itemId !== material.itemId) {
    throw new BomCalculationError(
      `Invalid recipe selection for item ${material.itemId}`,
    )
  }
  positive(selected.pieces, `recipe ${selected.recipeId} output`)
  return selected
}

export const calculatePlan = ({
  recipe,
  requiredQuantity,
  selectedRecipeIds = {},
}: PlannedRecipe): CalculatedPlan => {
  positive(requiredQuantity, "finished quantity")
  if (requiredQuantity > 999)
    throw new BomCalculationError("Finished quantity must be at most 999")
  positive(recipe.pieces, `recipe ${recipe.recipeId} output`)
  const rootRounds = Math.ceil(requiredQuantity / recipe.pieces)
  // Defaults are resolved once per item in this registered product, not once
  // per occurrence. A later occurrence must support the shared recipeId.
  const sharedChoices = new Map<string, string>()

  const expandMaterial = (
    material: Material,
    required: number,
    ancestorItems: ReadonlySet<string>,
    ancestorRecipes: ReadonlySet<string>,
  ): BomOccurrence => {
    const category = classifyMaterial(material)
    positive(required, `material ${material.itemId} requirement`)
    if (category !== "intermediate") {
      return {
        itemId: material.itemId,
        itemName: material.itemName,
        category,
        requiredQuantity: required,
        children: [],
      }
    }
    const existingChoice = sharedChoices.get(material.itemId)
    const selected = chooseRecipe(
      material,
      existingChoice === undefined
        ? selectedRecipeIds
        : { [material.itemId]: existingChoice },
    )
    sharedChoices.set(material.itemId, selected.recipeId)
    if (
      ancestorItems.has(material.itemId) ||
      ancestorRecipes.has(selected.recipeId)
    ) {
      throw new BomCalculationError(
        `Cyclic crafting path at ${material.itemId}`,
      )
    }
    const rounds = Math.ceil(required / selected.pieces)
    const nextItems = new Set([...ancestorItems, material.itemId])
    const nextRecipes = new Set([...ancestorRecipes, selected.recipeId])
    return {
      itemId: material.itemId,
      itemName: material.itemName,
      category,
      requiredQuantity: required,
      selectedRecipeId: selected.recipeId,
      children: selected.materials.map((child) => {
        positive(child.quantity, `recipe ${selected.recipeId} ingredient`)
        return expandMaterial(
          child,
          safeMultiply(rounds, child.quantity),
          nextItems,
          nextRecipes,
        )
      }),
    }
  }

  return {
    recipeId: recipe.recipeId,
    requiredQuantity,
    craftingRounds: rootRounds,
    materials: recipe.materials.map((material) => {
      positive(material.quantity, `recipe ${recipe.recipeId} ingredient`)
      return expandMaterial(
        material,
        safeMultiply(rootRounds, material.quantity),
        new Set([recipe.itemId]),
        new Set([recipe.recipeId]),
      )
    }),
  }
}
