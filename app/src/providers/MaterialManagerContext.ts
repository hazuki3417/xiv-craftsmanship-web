import { createContext } from "react";
import type { RecipeContextValue } from "@/app/_component/Recipe/Recipe.context";
import type { NodeDataType } from "@/hooks/useMaterialTree";

export type RecipeDataId = string;
export type RecipeData = {
	id: RecipeDataId;
	value: RecipeContextValue;
};

export interface MaterialManagerContextValue {
	recipes: RecipeData[];
}

export interface MaterialManagerContextAction {
	add: (
		id: RecipeDataId,
		callback: (recipe: RecipeContextValue) => RecipeContextValue,
	) => void;
	remove: (id: RecipeDataId) => void;
	fetch: (id: RecipeDataId) => RecipeContextValue;
	dispatch: (
		id: RecipeDataId,
		callback: (recipe: RecipeContextValue) => RecipeContextValue,
	) => void;
	aggregate: () => NodeDataType[];
	clear: () => void;
}

export type MaterialManagerContextType = {
	value: MaterialManagerContextValue;
	action: MaterialManagerContextAction;
};

export const MaterialManagerContext = createContext<
	MaterialManagerContextType | undefined
>(undefined);

