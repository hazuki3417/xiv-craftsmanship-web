import {
  emptyPlanningState,
  sameProduct,
  validFinishedQuantity,
  type PlanningState,
  type PlannedProduct,
} from "@/domain/planning/model"

export type PlanningAction =
  | { readonly type: "openPreview"; readonly product: PlannedProduct }
  | { readonly type: "selectRegistered"; readonly recipeId: string }
  | { readonly type: "setPreviewQuantity"; readonly quantity: number }
  | {
      readonly type: "selectPreviewRecipe"
      readonly itemId: string
      readonly recipeId: string
    }
  | { readonly type: "addPreview" }
  | { readonly type: "removeRegistered"; readonly recipeId: string }
  | { readonly type: "clearRegistered" }
  | {
      readonly type: "setRegisteredQuantity"
      readonly recipeId: string
      readonly quantity: number
    }
  | {
      readonly type: "selectRegisteredRecipe"
      readonly recipeId: string
      readonly itemId: string
      readonly selectedRecipeId: string
    }
  | {
      readonly type: "toggleAcquired"
      readonly itemId: string
      readonly availableItemIds: readonly string[]
    }
  | {
      readonly type: "toggleCompleted"
      readonly recipeId: string
      readonly availableRecipeIds: readonly string[]
    }
  | { readonly type: "restore"; readonly state: PlanningState }

const changedPlan = (
  state: PlanningState,
  registered: readonly PlannedProduct[],
  editor: PlanningState["editor"] = state.editor,
): PlanningState => ({
  ...state,
  registered,
  acquiredItemIds: [],
  completedRecipeIds: [],
  planRevision: state.planRevision + 1,
  editor,
})

const replaceProduct = (
  state: PlanningState,
  recipeId: string,
  change: (product: PlannedProduct) => PlannedProduct,
): PlanningState => {
  const index = state.registered.findIndex((p) => p.recipeId === recipeId)
  if (index === -1) return state
  const original = state.registered[index]
  const next = change(original)
  if (sameProduct(original, next)) return state
  const updated = state.registered.map((product, i) =>
    i === index ? next : product,
  )
  return changedPlan(state, updated)
}

/** All committed plan changes clear both progress sets in the SAME pure transition. */
export const planningReducer = (
  state: PlanningState,
  action: PlanningAction,
): PlanningState => {
  switch (action.type) {
    case "restore":
      return action.state
    case "openPreview":
      if (!validFinishedQuantity(action.product.quantity)) return state
      return { ...state, editor: { mode: "preview", product: action.product } }
    case "selectRegistered":
      return state.registered.some((p) => p.recipeId === action.recipeId)
        ? {
            ...state,
            editor: { mode: "registered", recipeId: action.recipeId },
          }
        : state
    case "setPreviewQuantity":
      return state.editor.mode === "preview" &&
        validFinishedQuantity(action.quantity) &&
        state.editor.product.quantity !== action.quantity
        ? {
            ...state,
            editor: {
              mode: "preview",
              product: { ...state.editor.product, quantity: action.quantity },
            },
          }
        : state
    case "selectPreviewRecipe": {
      if (state.editor.mode !== "preview" || !action.itemId || !action.recipeId)
        return state
      const product = state.editor.product
      if (product.selectedRecipeIds[action.itemId] === action.recipeId)
        return state
      return {
        ...state,
        editor: {
          mode: "preview",
          product: {
            ...product,
            selectedRecipeIds: {
              ...product.selectedRecipeIds,
              [action.itemId]: action.recipeId,
            },
          },
        },
      }
    }
    case "addPreview": {
      if (state.editor.mode !== "preview") return state
      const product = state.editor.product
      if (state.registered.some((p) => p.recipeId === product.recipeId))
        return state
      if (!validFinishedQuantity(product.quantity)) return state
      return changedPlan(state, [...state.registered, product], {
        mode: "registered",
        recipeId: product.recipeId,
      })
    }
    case "removeRegistered": {
      const product = state.registered.find(
        (p) => p.recipeId === action.recipeId,
      )
      if (!product) return state
      const editor =
        state.editor.mode === "registered" &&
        state.editor.recipeId === action.recipeId
          ? ({ mode: "none" } as const)
          : state.editor
      return changedPlan(
        state,
        state.registered.filter((p) => p.recipeId !== action.recipeId),
        editor,
      )
    }
    case "clearRegistered": {
      if (state.registered.length === 0) {
        return state.editor.mode === "none"
          ? state
          : { ...state, editor: { mode: "none" } }
      }
      return changedPlan(state, [], { mode: "none" })
    }
    case "setRegisteredQuantity":
      return validFinishedQuantity(action.quantity)
        ? replaceProduct(state, action.recipeId, (product) => ({
            ...product,
            quantity: action.quantity,
          }))
        : state
    case "selectRegisteredRecipe":
      return action.itemId && action.selectedRecipeId
        ? replaceProduct(state, action.recipeId, (product) => ({
            ...product,
            selectedRecipeIds: {
              ...product.selectedRecipeIds,
              [action.itemId]: action.selectedRecipeId,
            },
          }))
        : state
    case "toggleCompleted": {
      if (!action.availableRecipeIds.includes(action.recipeId)) return state
      const completed = new Set(state.completedRecipeIds)
      if (completed.has(action.recipeId)) completed.delete(action.recipeId)
      else completed.add(action.recipeId)
      return { ...state, completedRecipeIds: [...completed] }
    }
    case "toggleAcquired": {
      if (!action.availableItemIds.includes(action.itemId)) return state
      const acquired = new Set(state.acquiredItemIds)
      if (acquired.has(action.itemId)) acquired.delete(action.itemId)
      else acquired.add(action.itemId)
      return { ...state, acquiredItemIds: [...acquired] }
    }
  }
}

export { emptyPlanningState }
