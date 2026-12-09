import {
  getCraft,
  type Craft,
  type CraftSearchResult as ApiCraftSearchResult,
} from "@/openapi/client"

export type CraftCandidate = Readonly<
  Pick<Craft, "recipeId" | "name" | "job" | "craftLevel">
>

export const CRAFT_SEARCH_LIMIT = 50

export type CraftSearchResult = Readonly<
  Pick<ApiCraftSearchResult, "hasMore">
> & {
  readonly items: readonly CraftCandidate[]
}

export type CraftSearch = (
  name: string,
  signal: AbortSignal,
) => Promise<CraftSearchResult>

export const searchCrafts: CraftSearch = async (name, signal) => {
  const response = await getCraft({ name }, { signal })
  if (response.status !== 200) throw new Error("Craft search failed")
  const data: unknown = response.data
  if (typeof data !== "object" || data === null)
    throw new Error("Invalid craft search response")
  const { items, hasMore } = data as Record<string, unknown>
  if (
    !Array.isArray(items) ||
    items.length > CRAFT_SEARCH_LIMIT ||
    typeof hasMore !== "boolean" ||
    (hasMore && items.length !== CRAFT_SEARCH_LIMIT)
  )
    throw new Error("Invalid craft search response")
  const ids = new Set<string>()
  const candidates = items.map((value: unknown) => {
    if (typeof value !== "object" || value === null)
      throw new Error("Invalid craft")
    const { recipeId, name, job, craftLevel } = value as Record<string, unknown>
    if (
      typeof recipeId !== "string" ||
      !recipeId ||
      ids.has(recipeId) ||
      typeof name !== "string" ||
      !name.trim() ||
      typeof job !== "string" ||
      !job.trim() ||
      typeof craftLevel !== "number" ||
      !Number.isInteger(craftLevel) ||
      craftLevel < 0
    ) {
      throw new Error("Invalid craft")
    }
    ids.add(recipeId)
    return { recipeId, name, job, craftLevel }
  })
  return { items: candidates, hasMore }
}
