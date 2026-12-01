import type { RecipeContextValue } from "@/app/_component/Recipe/Recipe.context"
import { defaultRecipeContext } from "@/app/_component/Recipe/Recipe.context"
import type { RecipeData, RecipeDataId } from "@/app/_component/MaterialManagerProvider/MaterialManagerProvider.context"

/**
 * A pure state transition function. All craft-list modifications are expressed
 * as actions and applied without mutating previous state.
 *
 * Callbacks supplied in actions must be pure: React may replay a reducer.
 */
export type CraftListAction =
  | { type: "add"; id: RecipeDataId; create: (defaultValue: RecipeContextValue) => RecipeContextValue }
  | { type: "remove"; id: RecipeDataId }
  | { type: "update"; id: RecipeDataId; update: (value: RecipeContextValue) => RecipeContextValue }
  | { type: "clear" }

export const craftListReducer = (
  state: RecipeData[],
  action: CraftListAction,
): RecipeData[] => {
  switch (action.type) {
    case "add":
      return state.some((recipe) => recipe.id === action.id)
        ? state
        : [...state, { id: action.id, value: action.create(defaultRecipeContext) }]

    case "remove":
      return state.some((recipe) => recipe.id === action.id)
        ? state.filter((recipe) => recipe.id !== action.id)
        : state

    case "update": {
      const index = state.findIndex((recipe) => recipe.id === action.id)
      if (index === -1) return state

      const previous = state[index]
      const nextValue = action.update(previous.value)
      if (nextValue === previous.value) return state

      return state.map((recipe, position) =>
        position === index ? { ...previous, value: nextValue } : recipe
      )
    }

    case "clear":
      return state.length === 0 ? state : []
  }
}
