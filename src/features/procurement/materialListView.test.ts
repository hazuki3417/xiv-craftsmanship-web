import { describe, expect, it } from "vitest";
import type { RequiredMaterial } from "@/domain/bom/aggregate";
import { initialMaterialListView, nextMaterialSort, selectMaterials } from "./materialListView";

const rows: RequiredMaterial[] = [
  { itemId: "b", itemName: "コバルト鉱", category: "leaf", quantity: 12 },
  { itemId: "a", itemName: "コバルトインゴット", category: "intermediate", quantity: 6 },
  { itemId: "c", itemName: "ファイアシャード", category: "crystal", quantity: 12 },
  { itemId: "d", itemName: "コバルト鉱", category: "leaf", quantity: 12 },
];
const acquired = new Set(["a"]);
describe("selectMaterials", () => {
  it("shows all categories by default without changing source rows", () => {
    const result = selectMaterials(rows, acquired, initialMaterialListView);
    expect(result).toHaveLength(4);
    expect(rows.map(row => row.itemId)).toEqual(["b", "a", "c", "d"]);
    expect(result.map(row => row.itemId)).toEqual(selectMaterials(rows, new Set(), initialMaterialListView).map(row => row.itemId));
  });
  it("combines category OR with query and progress AND", () => {
    const result = selectMaterials(rows, acquired, { ...initialMaterialListView, query: " コバルト ", categories: ["leaf", "crystal"], progress: ["pending"] });
    expect(result.map(row => row.itemId)).toEqual(["b", "d"]);
  });
  it("filters completed items", () => {
    expect(selectMaterials(rows, acquired, { ...initialMaterialListView, progress: ["done"] }).map(row => row.itemId)).toEqual(["a"]);
  });
  it("sorts quantities both ways and stabilizes equal names by item ID", () => {
    const asc = selectMaterials(rows, acquired, { ...initialMaterialListView, sort: "quantityAsc" });
    const desc = selectMaterials(rows, acquired, { ...initialMaterialListView, sort: "quantityDesc" });
    expect(asc.map(row => row.quantity)).toEqual([6, 12, 12, 12]);
    expect(desc.map(row => row.quantity)).toEqual([12, 12, 12, 6]);
    expect(desc.filter(row => row.itemName === "コバルト鉱").map(row => row.itemId)).toEqual(["b", "d"]);
  });
  it("sorts names both ways", () => {
    const asc = selectMaterials(rows, acquired, initialMaterialListView);
    const desc = selectMaterials(rows, acquired, { ...initialMaterialListView, sort: "nameDesc" });
    expect(asc[0].itemName).toBe(desc[desc.length - 1].itemName);
    expect(desc[0].itemName).toBe(asc[asc.length - 1].itemName);
  });
  it("treats zero checked options as zero results, and all checked as all results", () => {
    expect(selectMaterials(rows, acquired, { ...initialMaterialListView, progress: [] })).toEqual([]);
    expect(selectMaterials(rows, acquired, { ...initialMaterialListView, categories: [] })).toEqual([]);
    expect(selectMaterials(rows, acquired, { ...initialMaterialListView, progress: ["pending", "done"] })).toHaveLength(4);
    expect(selectMaterials(rows, acquired, { ...initialMaterialListView, categories: ["intermediate", "crystal"] }).map(row => row.itemId).sort()).toEqual(["a", "c"]);
  });
  it("keeps sort order unchanged when acquired status changes", () => {
    for (const sort of ["none", "nameAsc", "nameDesc", "quantityAsc", "quantityDesc", "categoryAsc", "categoryDesc"] as const) {
      const view = { ...initialMaterialListView, sort };
      expect(selectMaterials(rows, new Set(["c"]), view)).toEqual(selectMaterials(rows, acquired, view));
    }
  });
  it("sorts categories in agreed order both ways with stable ties", () => {
    expect(selectMaterials(rows, acquired, { ...initialMaterialListView, sort: "categoryAsc" }).map(row => row.itemId)).toEqual(["a", "b", "d", "c"]);
    expect(selectMaterials(rows, acquired, { ...initialMaterialListView, sort: "categoryDesc" }).map(row => row.itemId)).toEqual(["c", "b", "d", "a"]);
  });
});

describe("nextMaterialSort", () => {
  it("cycles ascending, descending and none for every sortable column", () => {
    for (const field of ["name", "category", "quantity"] as const) {
      expect(nextMaterialSort("none", field)).toBe(`${field}Asc`);
      expect(nextMaterialSort(`${field}Asc`, field)).toBe(`${field}Desc`);
      expect(nextMaterialSort(`${field}Desc`, field)).toBe("none");
    }
  });
  it("starts ascending when a different column is selected", () => {
    expect(nextMaterialSort("nameAsc", "quantity")).toBe("quantityAsc");
    expect(nextMaterialSort("quantityDesc", "category")).toBe("categoryAsc");
    expect(nextMaterialSort("categoryDesc", "name")).toBe("nameAsc");
  });
});

describe("unsorted material selection", () => {
  it("preserves source order without mutating the source", () => {
    const result = selectMaterials(rows, acquired, { ...initialMaterialListView, sort: "none" });
    expect(result.map(row => row.itemId)).toEqual(["b", "a", "c", "d"]);
    expect(result).not.toBe(rows);
    expect(rows.map(row => row.itemId)).toEqual(["b", "a", "c", "d"]);
  });
  it("preserves source order while applying filters", () => {
    const result = selectMaterials(rows, acquired, { ...initialMaterialListView, sort: "none", query: "コバルト", categories: ["leaf", "intermediate"], progress: ["pending", "done"] });
    expect(result.map(row => row.itemId)).toEqual(["b", "a", "d"]);
  });
});
