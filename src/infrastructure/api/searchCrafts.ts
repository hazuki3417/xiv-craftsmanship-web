export interface CraftCandidate {
  readonly recipeId: string;
  readonly name: string;
  readonly job: string;
  readonly craftLevel: number;
}

export const CRAFT_SEARCH_LIMIT = 50;

export interface CraftSearchResult {
  readonly items: readonly CraftCandidate[];
  readonly hasMore: boolean;
}

export type CraftSearch = (name: string, signal: AbortSignal) => Promise<CraftSearchResult>;

export const searchCrafts: CraftSearch = async (name, signal) => {
  const response = await fetch(`/api/crafts?${new URLSearchParams({ name })}`, { signal, cache: "no-store" });
  if (!response.ok) throw new Error("Craft search failed");
  const data: unknown = await response.json();
  if (typeof data !== "object" || data === null) throw new Error("Invalid craft search response");
  const { items, hasMore } = data as Record<string, unknown>;
  if (!Array.isArray(items) || items.length > CRAFT_SEARCH_LIMIT || typeof hasMore !== "boolean"
    || (hasMore && items.length !== CRAFT_SEARCH_LIMIT)) throw new Error("Invalid craft search response");
  const ids = new Set<string>();
  const candidates = items.map((value: unknown) => {
    if (typeof value !== "object" || value === null) throw new Error("Invalid craft");
    const { recipeId, name, job, craftLevel } = value as Record<string, unknown>;
    if (typeof recipeId !== "string" || !recipeId || ids.has(recipeId)
      || typeof name !== "string" || !name.trim() || typeof job !== "string" || !job.trim()
      || typeof craftLevel !== "number" || !Number.isInteger(craftLevel) || craftLevel < 0) {
      throw new Error("Invalid craft");
    }
    ids.add(recipeId);
    return { recipeId, name, job, craftLevel };
  });
  return { items: candidates, hasMore };
};
