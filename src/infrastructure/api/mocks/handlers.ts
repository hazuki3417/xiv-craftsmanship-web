import { http, HttpResponse } from "msw"
import { getGetCraftUrl, getGetRecipeUrl } from "@/openapi/client"
import { browserApiPath } from "../browserPaths"
import { findMockRecipe, searchMockCatalog } from "./catalog"

/** Same payload contract as upstream; browser-facing URLs match Next.js route handlers. */
export const createHandlers = (baseUrl = "") => [
  http.get(
    `${baseUrl}${browserApiPath(getGetCraftUrl({ name: "" })).split("?")[0]}`,
    ({ request }) => {
      const name = new URL(request.url).searchParams.get("name")?.trim()
      if (!name)
        return HttpResponse.json({ error: "Name is required" }, { status: 400 })
      return HttpResponse.json(searchMockCatalog(name))
    },
  ),
  http.get(
    `${baseUrl}${browserApiPath(getGetRecipeUrl("recipeId")).replace(/recipeId$/, ":recipeId")}`,
    ({ params }) => {
      const recipe =
        typeof params.recipeId === "string"
          ? findMockRecipe(params.recipeId)
          : undefined
      return recipe
        ? HttpResponse.json(recipe)
        : HttpResponse.json({ error: "Recipe not found" }, { status: 404 })
    },
  ),
]

export const handlers = createHandlers()
