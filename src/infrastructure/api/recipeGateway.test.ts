import { afterEach, describe, expect, it, vi } from "vitest";
import { DEMO_RECIPE_ID, demoRecipe, loadRecipe, RecipeRequestError } from "./recipeGateway";
import { sampleRecipe } from "./fixtures/sampleRecipe";

afterEach(() => vi.unstubAllGlobals());

describe("recipe gateway", () => {
  it("loads the demo only for its explicit reserved recipe ID", async () => {
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    const result = await loadRecipe(DEMO_RECIPE_ID);
    expect(result).toEqual(demoRecipe());
    expect(result?.recipeId).toBe("demo:recipe-root");
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("loads real recipes from the same-origin proxy and strictly validates flags", async () => {
    const fetcher = vi.fn(async () => ({
      ok: true, status: 200, json: async () => sampleRecipe,
    }));
    vi.stubGlobal("fetch", fetcher);
    const recipe = await loadRecipe("recipe-root");
    expect(recipe?.recipeId).toBe("recipe-root");
    expect(fetcher).toHaveBeenCalledWith("/api/recipes/recipe-root", { cache: "no-store" });
  });

  it("does not silently replace incomplete API responses with a demo", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({
      ok: true, status: 200, json: async () => ({
        ...sampleRecipe, materials: [{ ...sampleRecipe.materials[0], isCraftable: undefined }],
      }),
    })));
    await expect(loadRecipe("recipe-root")).rejects.toThrow();
  });

  it("distinguishes confirmed missing recipe from temporary server failure", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, status: 404 })));
    await expect(loadRecipe("missing")).resolves.toBeNull();
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, status: 503 })));
    await expect(loadRecipe("server-down")).rejects.toBeInstanceOf(RecipeRequestError);
  });

  it("encodes incoming recipe IDs without changing the requested ID", async () => {
    const fetcher = vi.fn(async () => ({ ok: false, status: 404 }));
    vi.stubGlobal("fetch", fetcher);
    await loadRecipe("a/b");
    expect(fetcher).toHaveBeenCalledWith("/api/recipes/a%2Fb", { cache: "no-store" });
  });
});
