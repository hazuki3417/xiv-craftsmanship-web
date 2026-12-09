import type { ItemCategory, Material } from "./model"

/**
 * An item's intrinsic classification is independent of the chosen crafting
 * path. Missing/contradictory API attributes must never become "leaf".
 */
export class InvalidMaterialClassificationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "InvalidMaterialClassificationError"
  }
}

export const classifyMaterial = (
  material: Pick<
    Material,
    "itemId" | "usage" | "isCraftable" | "isCrystal" | "recipes"
  >,
): ItemCategory => {
  const { itemId, usage, isCraftable, isCrystal, recipes } = material
  if (typeof isCraftable !== "boolean" || typeof isCrystal !== "boolean") {
    throw new InvalidMaterialClassificationError(
      `Missing material flags: ${itemId}`,
    )
  }
  if (usage !== "crystal" && usage !== "material") {
    throw new InvalidMaterialClassificationError(`Invalid usage: ${itemId}`)
  }
  if (!Array.isArray(recipes)) {
    throw new InvalidMaterialClassificationError(
      `Missing recipe candidates: ${itemId}`,
    )
  }
  if (isCrystal && isCraftable) {
    throw new InvalidMaterialClassificationError(
      `Crystal is craftable: ${itemId}`,
    )
  }
  if ((usage === "crystal") !== isCrystal) {
    throw new InvalidMaterialClassificationError(
      `Usage/flag mismatch: ${itemId}`,
    )
  }
  if (isCraftable !== recipes.length > 0) {
    throw new InvalidMaterialClassificationError(
      `Recipe candidates/flag mismatch: ${itemId}`,
    )
  }
  if (isCrystal) return "crystal"
  return isCraftable ? "intermediate" : "leaf"
}
