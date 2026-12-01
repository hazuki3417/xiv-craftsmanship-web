import type { RecipeData, RecipeDataId } from "@/app/_component/MaterialManagerProvider/MaterialManagerProvider.context"

/** Registration identity is recipeId, not finished-item ID. */
export const hasCraft = (recipes: readonly RecipeData[], id: RecipeDataId): boolean =>
  recipes.some((recipe) => recipe.id === id)
