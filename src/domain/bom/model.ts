/** Domain model: independent of generated API DTOs, React, and diagram nodes. */
export type ItemCategory = "intermediate" | "leaf" | "crystal";
export type MaterialUsage = "material" | "crystal";

export interface Material {
  readonly itemId: string;
  readonly itemName: string;
  readonly quantity: number;
  readonly usage: MaterialUsage;
  readonly isCraftable: boolean;
  readonly isCrystal: boolean;
  readonly recipes: readonly Recipe[];
}

export interface Recipe {
  readonly recipeId: string;
  readonly itemId: string;
  readonly job: string;
  readonly itemName?: string;
  readonly craftLevel?: number;
  readonly pieces: number;
  readonly materials: readonly Material[];
}
