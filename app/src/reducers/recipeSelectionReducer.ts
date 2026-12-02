import type { Craft, Recipe } from "@/openapi";

/** The craft specification and its recipe tree form one editor selection. */
export type RecipeSelectionState = {
	spec: Craft | null;
	tree: Recipe | null;
};

export type RecipeSelectionAction =
	| { type: "setSpec"; spec: Craft }
	| { type: "setTree"; tree: Recipe }
	| { type: "clear" };

export const recipeSelectionReducer = (
	state: RecipeSelectionState,
	action: RecipeSelectionAction,
): RecipeSelectionState => {
	switch (action.type) {
		case "setSpec":
			return action.spec === state.spec ? state : { ...state, spec: action.spec };
		case "setTree":
			return action.tree === state.tree ? state : { ...state, tree: action.tree };
		case "clear":
			return state.spec === null && state.tree === null
				? state
				: { spec: null, tree: null };
	}
};
