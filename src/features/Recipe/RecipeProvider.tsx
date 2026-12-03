import type { FC, ReactNode } from "react";
import { RecipeContext } from "./Recipe.context";
import type { RecipeContextValue } from "@/types/recipe";
import { useRecipeState } from "./useRecipeState";

export interface RecipeProviderProps {
	value: RecipeContextValue;
	children: ReactNode;
}

/** Exposes the recipe editor state without owning its update logic. */
export const RecipeProvider: FC<RecipeProviderProps> = ({ value, children }) => {
	const recipe = useRecipeState(value);

	return <RecipeContext.Provider value={recipe}>{children}</RecipeContext.Provider>;
};
RecipeProvider.displayName = "features/Recipe/RecipeProvider";
