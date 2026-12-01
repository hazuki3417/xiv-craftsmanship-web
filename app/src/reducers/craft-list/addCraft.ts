import type { RecipeContextValue } from "@/app/_component/Recipe/Recipe.context"
import type { RecipeData, RecipeDataId } from "@/app/_component/MaterialManagerProvider/MaterialManagerProvider.context"
import { hasCraft } from "./hasCraft"

/** Duplicate registration does not replace or increase the saved quantity. */
export const addCraft = (
  recipes: readonly RecipeData[],
  id: RecipeDataId,
  value: RecipeContextValue,
): RecipeData[] =>
  hasCraft(recipes, id) ? recipes as RecipeData[] : [...recipes, { id, value }]
