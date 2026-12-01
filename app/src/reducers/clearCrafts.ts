import type { RecipeData } from "@/app/_component/MaterialManagerProvider/MaterialManagerProvider.context"

export const clearCrafts = (recipes: readonly RecipeData[]): RecipeData[] =>
  recipes.length === 0 ? recipes as RecipeData[] : []
