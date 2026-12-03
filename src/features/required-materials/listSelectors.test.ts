import { describe, expect, it } from "vitest";
import type { CalculatedPlan, BomOccurrence } from "@/domain/bom/calculate";
import { defaultMaterialListCriteria, selectMaterialList } from "./listSelectors";

const node = (id: string, name: string, category: BomOccurrence["category"], quantity: number): BomOccurrence => ({
  itemId: id, itemName: name, category, requiredQuantity: quantity, children: [],
});
const plan = (...materials: BomOccurrence[]): CalculatedPlan => ({
  recipeId: "root", requiredQuantity: 1, craftingRounds: 1, materials,
});
const plans = [
  plan(node("a", "銅鉱", "leaf", 2), node("b", "炎クリスタル", "crystal", 8)),
  plan(node("c", "銅インゴット", "intermediate", 4), node("a", "銅鉱", "leaf", 3)),
];

describe("selectMaterialList", () => {
  it("aggregates first and counts all rows before filtering", () => {
    const view = selectMaterialList(plans, ["a"], { ...defaultMaterialListCriteria(), search: "インゴット" });
    expect(view.rows.map((row) => row.itemId)).toEqual(["c"]);
    expect(view.totalCount).toBe(3);
    expect(view.acquiredCount).toBe(1);
    expect(view.visibleCount).toBe(1);
  });

  it("ORs selected categories, ANDs them with status and name search", () => {
    const criteria = {
      ...defaultMaterialListCriteria(),
      categories: ["leaf", "crystal"] as const,
      progress: "unacquired" as const,
    };
    expect(selectMaterialList(plans, ["a"], criteria).rows.map((x) => x.itemId)).toEqual(["b"]);
    expect(selectMaterialList(plans, ["a"], { ...criteria, search: "炎" }).rows.map((x) => x.itemId)).toEqual(["b"]);
    expect(selectMaterialList(plans, ["a"], { ...criteria, search: "銅" }).rows).toEqual([]);
    expect(selectMaterialList(plans, ["a"], { ...criteria, categories: [] }).totalCount).toBe(3);
  });

  it("supports only the four stable sort keys; acquisition does not reorder rows", () => {
    const original = structuredClone(plans);
    const order = (sort: "name-asc" | "name-desc" | "quantity-asc" | "quantity-desc", acquired: string[]) =>
      selectMaterialList(plans, acquired, { ...defaultMaterialListCriteria(), sort }).rows.map((x) => x.itemId);
    for (const sort of ["name-asc", "name-desc", "quantity-asc", "quantity-desc"] as const) {
      expect(order(sort, ["a"])).toEqual(order(sort, ["b", "c"]));
    }
    expect(order("quantity-asc", [])).toEqual(["c", "a", "b"]);
    expect(order("quantity-desc", [])).toEqual(["b", "a", "c"]);
    expect(plans).toEqual(original);
  });

  it("filtered status changes visibility but never recalculates required quantity", () => {
    const view = selectMaterialList(plans, ["a"], { ...defaultMaterialListCriteria(), progress: "unacquired" });
    expect(view.rows.some((x) => x.itemId === "a")).toBe(false);
    expect(selectMaterialList(plans, [], defaultMaterialListCriteria()).rows.find((x) => x.itemId === "a")?.quantity).toBe(5);
  });
});
