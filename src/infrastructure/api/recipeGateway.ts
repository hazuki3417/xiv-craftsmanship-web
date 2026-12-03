import type { Recipe } from "@/domain/bom/model";
import { validateRecipe } from "./validateRecipe";
import { sampleRecipe } from "./fixtures/sampleRecipe";

export const DEMO_RECIPE_ID = "demo:recipe-root";

/** Explicit sample mode. Never inferred as a fallback for failed API requests. */
export const demoRecipe = (): Recipe =>
  validateRecipe({ ...sampleRecipe, recipeId: DEMO_RECIPE_ID });

export class RecipeRequestError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
    this.name = "RecipeRequestError";
  }
}

/** A missing recipe is authoritative only for HTTP 404. All other failures block restore. */
export const loadRecipe = async (recipeId: string): Promise<Recipe | null> => {
  if (recipeId === DEMO_RECIPE_ID) return demoRecipe();
  const response = await fetch(`/api/recipes/${encodeURIComponent(recipeId)}`, {
    cache: "no-store",
  });
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new RecipeRequestError(
      response.status === 503
        ? "レシピAPIが設定されていません。"
        : "レシピ情報の取得に失敗しました。",
      response.status,
    );
  }
  return validateRecipe(await response.json());
};
