import { describe, expect, it } from "vitest";
import { calculatePlan } from "@/domain/bom/calculate";
import { aggregateMaterials } from "@/domain/bom/aggregate";
import { aggregateCrafting } from "@/domain/bom/aggregateCrafting";
import { planningStorageKey } from "@/infrastructure/storage/browserPlanningStore";
import { validateRecipe } from "../validateRecipe";
import { findMockRecipe, mockCatalog, searchMockCatalog } from "./catalog";

describe("mock API contract", () => {
  it("keeps all searchable recipes valid and restorable", () => {
    for (const raw of mockCatalog) {
      expect(raw.recipeId).toMatch(/^[0-9a-z]{11}$/);
      expect(raw.itemId).toMatch(/^[0-9a-z]{11}$/);
      expect(findMockRecipe(raw.recipeId)).toBe(raw);
      const recipe = validateRecipe(raw);
      const plan = calculatePlan({ recipe, requiredQuantity: 5 });
      expect(aggregateCrafting([plan], { [recipe.recipeId]: recipe }).length).toBeGreaterThan(0);
      expect(aggregateMaterials([plan]).length).toBeGreaterThan(0);
    }
  });
  it("searches by name, sorts exact matches and returns distinct recipes", () => {
    const result = searchMockCatalog(" コバルトインゴット ");
    expect(result.items.map(row => row.job)).toEqual(["鍛冶師", "甲冑師"]);
    expect(new Set(result.items.map(row => row.recipeId)).size).toBe(2);
    expect(new Set(result.items.map(row => row.itemId)).size).toBe(1);
    expect(result.hasMore).toBe(false);
  });
  it("limits after matching and handles empty results", () => {
    expect(searchMockCatalog("検証用").items).toHaveLength(50);
    expect(searchMockCatalog("検証用").hasMore).toBe(true);
    expect(searchMockCatalog("存在しない名称")).toEqual({ items: [], hasMore: false });
    expect(findMockRecipe("missing")).toBeUndefined();
  });
  it("does not reuse real browser planning storage", () => {
    expect(planningStorageKey(false)).toBe("xiv-craftsmanship:planning:v1");
    expect(planningStorageKey(true)).not.toBe(planningStorageKey(false));
  });
});
