import { getRecipe } from "@/openapi/client"
import type { Recipe } from "@/domain/bom/model"
import { validateRecipe } from "./validateRecipe"
export class RecipeRequestError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message)
    this.name = "RecipeRequestError"
  }
}

/** A missing recipe is authoritative only for HTTP 404. All other failures block restore. */
export const loadRecipe = async (recipeId: string): Promise<Recipe | null> => {
  const response = await getRecipe(encodeURIComponent(recipeId))
  if (response.status === 404) return null
  if (response.status !== 200) {
    throw new RecipeRequestError(
      response.status === 503
        ? "レシピAPIが設定されていません。"
        : "レシピ情報の取得に失敗しました。",
      response.status,
    )
  }
  return validateRecipe(response.data)
}
