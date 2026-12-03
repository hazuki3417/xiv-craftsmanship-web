import { Depth } from "@/lib";
import type { Craft, Recipe } from "@/openapi";
import type { Node, Edge } from "@/hooks/useMaterialTree";
import { parseRecipeTree } from "./parseRecipeTree";

export type RecipeDiagram = {
	nodes: Node[];
	edges: Edge[];
};

/**
 * Builds a diagram for the selected recipe at the requested finished quantity.
 * The caller owns ID generation; the resulting graph is independent of React state.
 */
export const buildRecipeDiagram = (
	craft: Craft,
	recipe: Recipe,
	quantity: number,
	rootId: string,
): RecipeDiagram => {
	const depth = {
		x: new Depth(),
		y: new Depth(),
	};

	const root: Node = {
		id: rootId,
		type: "childNode",
		data: {
			nodeType: "root",
			itemType: "material",
			itemId: craft.itemId,
			itemName: craft.name,
			pieces: craft.pieces,
			unit: 1,
			quantity,
			source: "",
			depth: { x: depth.x.getDepth(), y: depth.y.getDepth() },
		},
		position: { x: 0, y: 0 },
	};

	const children = parseRecipeTree(recipe, root, depth);
	return {
		nodes: [root, ...children.nodes],
		edges: children.edges,
	};
};
