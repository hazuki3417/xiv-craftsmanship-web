import type { Node, Edge } from "@/hooks/useMaterialTree";
import type { Craft, Recipe } from "@/openapi";

/** Recipe state snapshot independent of React Context and UI features. */
export interface RecipeContextValue {
	spec: Craft | null;
	tree: Recipe | null;
	nodes: Node[];
	edges: Edge[];
	quantity: {
		count: number;
	};
}

export const defaultRecipeContext: RecipeContextValue = {
	spec: null,
	tree: null,
	nodes: [],
	edges: [],
	quantity: {
		count: 1,
	},
};
