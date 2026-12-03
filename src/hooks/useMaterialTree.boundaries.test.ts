import { describe, expect, it } from "vitest";
import { calcQuantity, type Node, type NodeType } from "./useMaterialTree";

const makeNode = (
  id: string,
  nodeType: NodeType,
  depth: number,
  pieces: number,
  unit: number,
): Node => ({
  id,
  type: "childNode",
  position: { x: 0, y: 0 },
  data: {
    nodeType,
    itemType: "material",
    itemId: id,
    itemName: id,
    pieces,
    unit,
    quantity: 0,
    source: "",
    depth: { x: depth, y: 0 },
  },
});

describe("calcQuantity: desired finished items", () => {
  it.each([
    [1, 2],
    [2, 2],
    [3, 2],
    [4, 4],
    [5, 4],
    [6, 4],
    [7, 6],
    [999, 666],
  ])("requires %i finished items -> %i materials with 3 pieces per craft", (request, expected) => {
    const tree = [
      makeNode("finished", "root", 0, 3, 1),
      makeNode("material", "leaf", 1, 0, 2),
    ];

    const result = calcQuantity(tree, request);
    expect(result[0].data.quantity).toBe(request);
    expect(result[1].data.quantity).toBe(expected);
  });

  it("rounds intermediate crafting per occurrence and returns to ancestor siblings", () => {
    const tree = [
      makeNode("A", "root", 0, 1, 1),
      makeNode("B", "internal", 1, 1, 1),
      makeNode("X1", "internal", 2, 3, 1),
      makeNode("Y1", "leaf", 3, 0, 5),
      makeNode("X2", "internal", 2, 3, 1),
      makeNode("Y2", "leaf", 3, 0, 5),
      makeNode("C", "leaf", 1, 0, 2),
    ];

    const result = calcQuantity(tree, 1);
    expect(result.map((node) => node.data.quantity)).toEqual([1, 1, 1, 5, 1, 5, 2]);
    expect(result.filter((node) => node.id.startsWith("Y"))
      .reduce((total, node) => total + node.data.quantity, 0)).toBe(10);
  });

  it("does not mutate input nodes", () => {
    const tree = [
      makeNode("A", "root", 0, 3, 1),
      makeNode("M", "leaf", 1, 0, 2),
    ];
    const updated = calcQuantity(tree, 4);

    expect(tree.map((node) => node.data.quantity)).toEqual([0, 0]);
    expect(updated.map((node) => node.data.quantity)).toEqual([4, 4]);
  });
});
