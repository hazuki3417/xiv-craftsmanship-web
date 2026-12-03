import { describe, expect, it } from "vitest";
import type { NodeDataType } from "@/types/materialTree";
import { prepareMaterialItems } from "./prepareMaterialItems";

const make = (
  itemId: string,
  itemType: string,
  nodeType: NodeDataType["nodeType"],
  quantity: number,
): NodeDataType => ({
  itemId, itemName: itemId, itemType, nodeType, quantity,
  pieces: 0, unit: 1, source: "", depth: { x: 1, y: 0 },
});
const items: NodeDataType[] = [
  make("Iron", "material", "leaf", 2),
  make("Crystal", "crystal", "leaf", 3),
  make("Ingot", "material", "internal", 4),
  make("Iron", "material", "leaf", 5),
];
const descending = { name: "none", quantity: "descending" } as const;

describe("prepareMaterialItems", () => {
  it("filters and aggregates crystals", () => {
    expect(prepareMaterialItems(items, "crystal", descending).map((i) => [i.itemId, i.quantity]))
      .toEqual([["Crystal", 3]]);
  });
  it("distinguishes intermediate and leaf materials", () => {
    expect(prepareMaterialItems(items, "internal", descending).map((i) => i.itemId))
      .toEqual(["Ingot"]);
    expect(prepareMaterialItems(items, "leaf", descending).map((i) => [i.itemId, i.quantity]))
      .toEqual([["Iron", 7]]);
  });
  it("aggregates all items in the mini table and sorts by quantity", () => {
    expect(prepareMaterialItems(items, "all", descending).map((i) => [i.itemId, i.quantity]))
      .toEqual([["Iron", 7], ["Ingot", 4], ["Crystal", 3]]);
  });
  it("does not mutate its input while sorting", () => {
    const snapshot = items.map((i) => ({ ...i }));
    prepareMaterialItems(items, "all", descending);
    expect(items).toEqual(snapshot);
  });
  it("sorts names ascending without changing the inputs", () => {
    expect(prepareMaterialItems(items, "all", { name: "ascending", quantity: "none" })
      .map((i) => i.itemId)).toEqual(["Crystal", "Ingot", "Iron"]);
  });
});
