export interface CraftCandidate {
  readonly recipeId: string;
  readonly name: string;
  readonly job: string;
  readonly craftLevel: number;
}

export type CraftSearch = (name: string, signal: AbortSignal) => Promise<readonly CraftCandidate[]>;

export const searchCrafts: CraftSearch = async (name, signal) => {
  const response = await fetch(`/api/crafts?${new URLSearchParams({ name })}`, { signal, cache: "no-store" });
  if (!response.ok) throw new Error("Craft search failed");
  const data: unknown = await response.json();
  if (!Array.isArray(data)) throw new Error("Invalid craft search response");
  const ids = new Set<string>();
  return data.map((value: unknown) => {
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
};
