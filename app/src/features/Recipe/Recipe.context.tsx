import { createContext, useContext } from "react";
import type { Node, Edge } from "@/hooks";
import type { Craft, Recipe } from "@/openapi";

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

export interface RecipeContextAction {
	spec: {
		set: (spce: Craft) => void;
	};
	tree: {
		set: (tree: Recipe) => void;
	};
	quantity: {
		set: (value: string | number) => void;
		countUp: () => void;
		countDown: () => void;
	};
	clear: () => void;
}

export type RecipeContextType = {
	value: RecipeContextValue;
	action: RecipeContextAction;
};

export const RecipeContext = createContext<RecipeContextType | undefined>(
	undefined,
);

export const useRecipe = () => {
	const context = useContext(RecipeContext);
	if (context === undefined) {
		throw new Error("useRecipe must be used within a Recipe");
	}
	return context;
};
