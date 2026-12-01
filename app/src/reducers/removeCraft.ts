import type { RecipeData, RecipeDataId } from "@/app/_component/MaterialManagerProvider/MaterialManagerProvider.context"
import { hasCraft } from "./hasCraft"

export const removeCraft = (
  recipes: readonly RecipeData[],
  id: RecipeDataId,
): RecipeData[] =>
  hasCraft(recipes, id)
    ? recipes.filter((recipe) => recipe.id !== id)
    : recipes as RecipeData[]
