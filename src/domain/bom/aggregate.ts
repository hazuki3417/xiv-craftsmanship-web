import type { ItemCategory } from "./model"
import type { BomOccurrence, CalculatedPlan } from "./calculate"
import { BomCalculationError } from "./calculate"

export interface RequiredMaterial {
  readonly itemId: string
  readonly itemName: string
  readonly category: ItemCategory
  readonly quantity: number
}

/** Aggregate only after each occurrence has been expanded and rounded independently. */
export const aggregateMaterials = (
  plans: readonly CalculatedPlan[],
): RequiredMaterial[] => {
  const rows = new Map<string, RequiredMaterial>()
  const addOccurrence = (node: BomOccurrence): void => {
    const current = rows.get(node.itemId)
    if (
      current &&
      (current.category !== node.category || current.itemName !== node.itemName)
    ) {
      throw new BomCalculationError(
        `Conflicting item metadata for ${node.itemId}`,
      )
    }
    const quantity = (current?.quantity ?? 0) + node.requiredQuantity
    if (!Number.isSafeInteger(quantity)) {
      throw new BomCalculationError(
        `Material aggregate overflow: ${node.itemId}`,
      )
    }
    rows.set(node.itemId, {
      itemId: node.itemId,
      itemName: node.itemName,
      category: node.category,
      quantity,
    })
    node.children.forEach(addOccurrence)
  }
  plans.forEach((plan) => {
    plan.materials.forEach(addOccurrence)
  })
  return [...rows.values()]
}
