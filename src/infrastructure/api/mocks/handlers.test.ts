import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { setupServer } from "msw/node"
import { validateRecipe } from "../validateRecipe"
import { createHandlers } from "./handlers"

const baseUrl = "http://localhost:3001"
const server = setupServer(...createHandlers(baseUrl))
beforeAll(() => server.listen({ onUnhandledRequest: "error" }))
afterAll(() => server.close())

describe("MSW mock HTTP boundary", () => {
  it("returns consistent search and detail responses", async () => {
    const search = await fetch(
      `${baseUrl}/api/craft?${new URLSearchParams({ name: "コバルトインゴット" })}`,
    )
    expect(search.status).toBe(200)
    const result = await search.json()
    expect(result.items).toHaveLength(2)
    for (const item of result.items) {
      const detail = await fetch(`${baseUrl}/api/recipe/${item.recipeId}`)
      expect(detail.status).toBe(200)
      const recipe = validateRecipe(await detail.json())
      expect(recipe).toMatchObject({
        recipeId: item.recipeId,
        itemId: item.itemId,
        itemName: item.name,
        job: item.job,
        craftLevel: item.craftLevel,
        pieces: item.pieces,
      })
    }
  })
  it("returns 400 for empty input, 404 for missing recipe, and successful empty search", async () => {
    expect((await fetch(`${baseUrl}/api/craft`)).status).toBe(400)
    expect((await fetch(`${baseUrl}/api/recipe/missing`)).status).toBe(404)
    const response = await fetch(
      `${baseUrl}/api/craft?${new URLSearchParams({ name: "存在しない名称" })}`,
    )
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ items: [], hasMore: false })
  })
})
