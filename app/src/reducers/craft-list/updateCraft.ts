import type { RecipeContextValue } from "@/app/_component/Recipe/Recipe.context"
import type { RecipeData, RecipeDataId } from "@/app/_component/MaterialManagerProvider/MaterialManagerProvider.context"

/** Update just one registration without mutating earlier React state snapshots. */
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
