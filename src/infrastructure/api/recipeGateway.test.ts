import { afterEach, describe, expect, it, vi } from "vitest"
import { loadRecipe, RecipeRequestError } from "./recipeGateway"
import { sampleRecipe } from "./fixtures/sampleRecipe.fixture"

afterEach(() => vi.unstubAllGlobals())

describe("recipe gateway", () => {
  it("loads real recipes from the same-origin proxy and strictly validates flags", async () => {
    const fetcher = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => sampleRecipe,
    }))
    vi.stubGlobal("fetch", fetcher)
    const recipe = await loadRecipe("recipe-root")
    expect(recipe?.recipeId).toBe("recipe-root")
    expect(fetcher).toHaveBeenCalledWith(
      "/api/recipe/recipe-root",
      expect.objectContaining({ method: "GET", cache: "no-store" }),
    )
  })

  it("rejects incomplete API responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        status: 200,
        json: async () => ({
          ...sampleRecipe,
          materials: [{ ...sampleRecipe.materials[0], isCraftable: undefined }],
        }),
      })),
    )
    await expect(loadRecipe("recipe-root")).rejects.toThrow()
  })

  it("distinguishes confirmed missing recipe from temporary server failure", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: 404 })),
    )
    await expect(loadRecipe("missing")).resolves.toBeNull()
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: 503 })),
    )
    await expect(loadRecipe("server-down")).rejects.toBeInstanceOf(
      RecipeRequestError,
    )
  })

  it("encodes incoming recipe IDs without changing the requested ID", async () => {
    const fetcher = vi.fn(async () => new Response(null, { status: 404 }))
    vi.stubGlobal("fetch", fetcher)
    await loadRecipe("a/b")
    expect(fetcher).toHaveBeenCalledWith(
      "/api/recipe/a%2Fb",
      expect.objectContaining({ method: "GET", cache: "no-store" }),
    )
  })
})
