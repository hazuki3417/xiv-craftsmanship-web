import { createContext, useContext } from "react";
import type { Craft, Recipe } from "@/openapi";
import type { RecipeContextValue } from "@/types/recipe";

export { defaultRecipeContext } from "@/types/recipe";
export type { RecipeContextValue } from "@/types/recipe";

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
