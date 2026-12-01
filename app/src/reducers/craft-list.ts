import type { NodeDataType } from "@/hooks/useMaterialTree"
import type { RecipeContextValue } from "@/app/_component/Recipe/Recipe.context"
import type { RecipeData, RecipeDataId } from "@/app/_component/MaterialManagerProvider/MaterialManagerProvider.context"

/**
 * Craft-list operations are pure: the caller owns React state, while these
 * functions preserve references for no-ops and never mutate previous entries.
 * The registration identity is recipeId, not itemId.
 */
export const hasCraft = (recipes: readonly RecipeData[], id: RecipeDataId): boolean =>
  recipes.some((recipe) => recipe.id === id)

export const addCraft = (
  recipes: readonly RecipeData[],
  id: RecipeDataId,
  value: RecipeContextValue,
): RecipeData[] =>
  hasCraft(recipes, id) ? recipes as RecipeData[] : [...recipes, { id, value }]

export const removeCraft = (
  recipes: readonly RecipeData[],
  id: RecipeDataId,
): RecipeData[] =>
  hasCraft(recipes, id)
    ? recipes.filter((recipe) => recipe.id !== id)
    : recipes as RecipeData[]

export const updateCraft = (
  recipes: readonly RecipeData[],
  id: RecipeDataId,
  update: (value: RecipeContextValue) => RecipeContextValue,
): RecipeData[] => {
  const index = recipes.findIndex((recipe) => recipe.id === id)
  if (index < 0) return recipes as RecipeData[]

  const previous = recipes[index]
  const nextValue = update(previous.value)
  if (nextValue === previous.value) return recipes as RecipeData[]

  return recipes.map((recipe, position) =>
    position === index ? { ...previous, value: nextValue } : recipe
  )
}

export const clearCrafts = (recipes: readonly RecipeData[]): RecipeData[] =>
  recipes.length === 0 ? recipes as RecipeData[] : []

/**
 * Return all non-root BOM entries, keeping each product and each occurrence
 * independent. Grouping by itemId happens later in the material tables, after
 * each crafting path has been rounded.
 */
export const getCraftMaterialNodes = (
  recipes: readonly RecipeData[],
): NodeDataType[] =>
  recipes.flatMap((recipe) =>
    recipe.value.nodes
      .filter((node) => node.data.nodeType !== "root")
      .map((node) => node.data)
  )
