import { describe, expect, it } from "vitest";
import type { RequiredMaterial } from "@/domain/bom/aggregate";
import { initialMaterialListView, selectMaterials } from "./materialListView";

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
    const result = selectMaterials(rows, acquired, { ...initialMaterialListView, query: " コバルト ", categories: ["leaf", "crystal"], progress: "pending" });
    expect(result.map(row => row.itemId)).toEqual(["b", "d"]);
  });
  it("filters completed items", () => {
    expect(selectMaterials(rows, acquired, { ...initialMaterialListView, progress: "done" }).map(row => row.itemId)).toEqual(["a"]);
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
});
