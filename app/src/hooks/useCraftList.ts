import { useCallback, useMemo, useReducer } from "react"
import type { RecipeContextValue } from "@/app/_component/Recipe/Recipe.context"
import { defaultRecipeContext } from "@/app/_component/Recipe/Recipe.context"
import type { RecipeDataId } from "@/app/_component/MaterialManagerProvider/MaterialManagerProvider.context"
import { getCraftMaterialNodes } from "@/functions/getCraftMaterialNodes"
import { craftListReducer } from "@/reducers/craftListReducer"

/**
 * React integration for the pure craft-list reducer.
 * Keep the existing MaterialManagerContext API unchanged.
 */
export const useCraftList = () => {
  const [recipes, dispatchAction] = useReducer(craftListReducer, [])

  const add = useCallback((
    id: RecipeDataId,
    create: (value: RecipeContextValue) => RecipeContextValue,
  ) => {
    dispatchAction({ type: "add", id, value: create(defaultRecipeContext) })
  }, [])

  const remove = useCallback((id: RecipeDataId) => {
    dispatchAction({ type: "remove", id })
  }, [])

  const dispatch = useCallback((
    id: RecipeDataId,
    update: (value: RecipeContextValue) => RecipeContextValue,
  ) => {
    dispatchAction({ type: "update", id, update })
  }, [])

  const clear = useCallback(() => {
    dispatchAction({ type: "clear" })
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
