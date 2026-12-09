import {
  BomCalculationError,
  type BomOccurrence,
  type CalculatedPlan,
} from "./calculate"
import type { Recipe } from "./model"

export type CraftingRole = "product" | "intermediate"
export interface CraftingRow {
  readonly recipeId: string
  readonly itemName: string
  readonly job: string
  readonly craftLevel: number | null
  readonly roles: readonly CraftingRole[]
  readonly stage: number
  readonly rounds: number
  readonly output: number
}

interface Entry {
  readonly recipe: Recipe
  itemName: string | undefined
  craftLevel: number | null
  readonly roles: Set<CraftingRole>
  readonly dependencies: Set<string>
  rounds: number
}

const safe = (n: number): number => {
  if (!Number.isSafeInteger(n) || n <= 0)
    throw new BomCalculationError("Invalid crafting quantity")
  return n
}

/** Follow only selected, already expanded BOM occurrences. Never pool requirements before rounding. */
export function aggregateCrafting(
  plans: readonly CalculatedPlan[],
  recipes: Readonly<Record<string, Recipe>>,
): CraftingRow[] {
  const entries = new Map<string, Entry>()
  const visit = (
    recipe: Recipe,
    name: string | undefined,
    rounds: number,
    role: CraftingRole,
    children: readonly BomOccurrence[],
  ): void => {
    safe(rounds)
    safe(recipe.pieces)
    const existing = entries.get(recipe.recipeId)
    if (
      existing &&
      (existing.recipe.itemId !== recipe.itemId ||
        existing.recipe.job !== recipe.job ||
        existing.recipe.pieces !== recipe.pieces ||
        (existing.itemName !== undefined &&
          name !== undefined &&
          existing.itemName !== name) ||
        (existing.craftLevel !== null &&
          recipe.craftLevel !== undefined &&
          existing.craftLevel !== recipe.craftLevel))
    ) {
      throw new BomCalculationError("Conflicting crafting recipe metadata")
    }
    const entry: Entry = existing ?? {
      recipe,
      itemName: name,
      craftLevel: recipe.craftLevel ?? null,
      roles: new Set(),
      dependencies: new Set(),
      rounds: 0,
    }
    entry.itemName ??= name
    entry.craftLevel ??= recipe.craftLevel ?? null
    entry.rounds = safe(entry.rounds + rounds)
    entry.roles.add(role)
    entries.set(recipe.recipeId, entry)
    if (children.length !== recipe.materials.length)
      throw new BomCalculationError("Inconsistent BOM occurrence")
    children.forEach((child, index) => {
      const material = recipe.materials[index]
      if (
        child.itemId !== material.itemId ||
        child.itemName !== material.itemName ||
        child.requiredQuantity !== safe(rounds * material.quantity)
      ) {
        throw new BomCalculationError("Inconsistent BOM material")
      }
      if (child.category !== "intermediate") return
      const selected = material.recipes.find(
        (candidate) => candidate.recipeId === child.selectedRecipeId,
      )
      if (!selected || selected.itemId !== child.itemId)
        throw new BomCalculationError("Missing selected crafting recipe")
      entry.dependencies.add(selected.recipeId)
      visit(
        selected,
        child.itemName,
        Math.ceil(child.requiredQuantity / safe(selected.pieces)),
        "intermediate",
        child.children,
      )
    })
  }
  for (const plan of plans) {
    const recipe = recipes[plan.recipeId]
    if (
      !recipe ||
      recipe.recipeId !== plan.recipeId ||
      plan.craftingRounds !==
        Math.ceil(plan.requiredQuantity / safe(recipe.pieces))
    ) {
      throw new BomCalculationError("Missing or inconsistent registered recipe")
    }
    visit(
      recipe,
      recipe.itemName,
      plan.craftingRounds,
      "product",
      plan.materials,
    )
  }
  const stages = new Map<string, number>()
  const active = new Set<string>()
  const stageFor = (id: string): number => {
    const cached = stages.get(id)
    if (cached !== undefined) return cached
    if (active.has(id))
      throw new BomCalculationError("Cyclic combined crafting dependencies")
    const entry = entries.get(id)
    if (!entry) throw new BomCalculationError("Missing crafting dependency")
    active.add(id)
    let stage = 1
    for (const child of entry.dependencies)
      stage = Math.max(stage, stageFor(child) + 1)
    active.delete(id)
    stages.set(id, stage)
    return stage
  }
  return [...entries].map(([recipeId, entry]) => ({
    recipeId,
    itemName: entry.itemName ?? "アイテム名未取得",
    job: entry.recipe.job,
    craftLevel: entry.craftLevel,
    roles: (["product", "intermediate"] as const).filter((role) =>
      entry.roles.has(role),
    ),
    stage: stageFor(recipeId),
    rounds: entry.rounds,
    output: safe(entry.rounds * entry.recipe.pieces),
  }))
}
