import { useCallback, useMemo, useState } from "react"
import type { RecipeContextValue } from "@/app/_component/Recipe/Recipe.context"
import { defaultRecipeContext } from "@/app/_component/Recipe/Recipe.context"
import type { RecipeData, RecipeDataId } from "@/app/_component/MaterialManagerProvider/MaterialManagerProvider.context"
import { addCraft } from "@/reducers/craft-list/addCraft"
import { clearCrafts } from "@/reducers/craft-list/clearCrafts"
import { getCraftMaterialNodes } from "@/reducers/craft-list/getCraftMaterialNodes"
import { removeCraft } from "@/reducers/craft-list/removeCraft"
import { updateCraft } from "@/reducers/craft-list/updateCraft"

/** Frontend-only list state; React bindings stay separate from pure operations. */
export const useCraftList = () => {
  const [recipes, setRecipes] = useState<RecipeData[]>([])

  const add = useCallback((
    id: RecipeDataId,
    create: (value: RecipeContextValue) => RecipeContextValue,
  ) => {
    setRecipes((current) =>
      current.some((recipe) => recipe.id === id)
        ? current
        : addCraft(current, id, create(defaultRecipeContext))
    )
  }, [])

  const remove = useCallback((id: RecipeDataId) => {
    setRecipes((current) => removeCraft(current, id))
  }, [])

  const dispatch = useCallback((
    id: RecipeDataId,
    update: (value: RecipeContextValue) => RecipeContextValue,
  ) => {
    setRecipes((current) => updateCraft(current, id, update))
  }, [])

  const clear = useCallback(() => {
    setRecipes(clearCrafts)
  }, [])

  const fetch = useCallback((id: RecipeDataId): RecipeContextValue => {
    const found = recipes.find((recipe) => recipe.id === id)
    if (!found) throw new Error(`recipe not found: ${id}`)
    return found.value
  }, [recipes])

  const materials = useMemo(() => getCraftMaterialNodes(recipes), [recipes])
  const aggregate = useCallback(() => materials, [materials])

  return { recipes, add, remove, dispatch, fetch, aggregate, clear }
}
