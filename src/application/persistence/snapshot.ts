import {
  validFinishedQuantity,
  type EditorSelection,
  type PlannedProduct,
  type PlanningState,
} from "@/domain/planning/model"

export const PLANNING_SCHEMA_VERSION = 2

export class InvalidPlanningSnapshotError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "InvalidPlanningSnapshotError"
  }
}

const object = (input: unknown): Record<string, unknown> => {
  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    throw new InvalidPlanningSnapshotError("Expected object")
  }
  return input as Record<string, unknown>
}
const identifier = (input: unknown): string => {
  if (typeof input !== "string" || !input.trim()) {
    throw new InvalidPlanningSnapshotError("Expected nonempty identifier")
  }
  return input
}
const selectedRecipes = (input: unknown): Readonly<Record<string, string>> => {
  const record = object(input)
  const result: Record<string, string> = Object.create(null) as Record<
    string,
    string
  >
  for (const [itemId, recipeId] of Object.entries(record)) {
    result[identifier(itemId)] = identifier(recipeId)
  }
  return result
}
const product = (input: unknown): PlannedProduct => {
  const value = object(input)
  if (
    typeof value.quantity !== "number" ||
    !validFinishedQuantity(value.quantity)
  ) {
    throw new InvalidPlanningSnapshotError("Invalid finished quantity")
  }
  return {
    recipeId: identifier(value.recipeId),
    quantity: value.quantity,
    selectedRecipeIds: selectedRecipes(value.selectedRecipeIds),
  }
}
const editor = (input: unknown): EditorSelection => {
  const value = object(input)
  switch (value.mode) {
    case "none":
      return { mode: "none" }
    case "preview":
      return { mode: "preview", product: product(value.product) }
    case "registered":
      return { mode: "registered", recipeId: identifier(value.recipeId) }
    default:
      throw new InvalidPlanningSnapshotError("Invalid editor mode")
  }
}

/** Parse only metadata and user intent. Never deserialize BOM nodes as a source of truth. */
export const decodePlanningSnapshot = (json: string): PlanningState => {
  let parsed: unknown
  try {
    parsed = JSON.parse(json)
  } catch {
    throw new InvalidPlanningSnapshotError("Invalid JSON")
  }
  const data = object(parsed)
  if (
    data.schemaVersion !== 1 &&
    data.schemaVersion !== PLANNING_SCHEMA_VERSION
  ) {
    throw new InvalidPlanningSnapshotError("Unknown schema version")
  }
  if (
    typeof data.planRevision !== "number" ||
    !Number.isSafeInteger(data.planRevision) ||
    data.planRevision < 0
  ) {
    throw new InvalidPlanningSnapshotError("Invalid plan revision")
  }
  if (!Array.isArray(data.registered) || !Array.isArray(data.acquiredItemIds)) {
    throw new InvalidPlanningSnapshotError(
      "Invalid registered products or acquisitions",
    )
  }
  const registered = (data.registered as unknown[]).map(product)
  const recipeIds = registered.map((value) => value.recipeId)
  if (new Set(recipeIds).size !== registered.length) {
    throw new InvalidPlanningSnapshotError("Duplicate registered recipeId")
  }
  const acquiredItemIds = (data.acquiredItemIds as unknown[]).map(identifier)
  if (new Set(acquiredItemIds).size !== acquiredItemIds.length) {
    throw new InvalidPlanningSnapshotError("Duplicate acquired itemId")
  }
  // Version 1 predates crafting progress. Keep its plan and acquisitions.
  const rawCompleted = data.schemaVersion === 1 ? [] : data.completedRecipeIds
  if (!Array.isArray(rawCompleted)) {
    throw new InvalidPlanningSnapshotError("Invalid completed recipes")
  }
  const completedRecipeIds = (rawCompleted as unknown[]).map(identifier)
  if (new Set(completedRecipeIds).size !== completedRecipeIds.length) {
    throw new InvalidPlanningSnapshotError("Duplicate completed recipeId")
  }
  const selectedEditor = editor(data.editor)
  if (
    selectedEditor.mode === "registered" &&
    !recipeIds.includes(selectedEditor.recipeId)
  ) {
    throw new InvalidPlanningSnapshotError(
      "Selected registered recipe is missing",
    )
  }
  return {
    registered,
    acquiredItemIds,
    completedRecipeIds,
    planRevision: data.planRevision,
    editor: selectedEditor,
  }
}

export const encodePlanningSnapshot = (state: PlanningState): string =>
  JSON.stringify({
    schemaVersion: PLANNING_SCHEMA_VERSION,
    planRevision: state.planRevision,
    registered: state.registered,
    acquiredItemIds: state.acquiredItemIds,
    completedRecipeIds: state.completedRecipeIds,
    editor: state.editor,
  })
