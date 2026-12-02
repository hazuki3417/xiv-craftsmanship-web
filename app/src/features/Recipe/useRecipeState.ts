import { useReducer, useEffect, useCallback, useRef } from "react";
import type { Craft, Recipe } from "@/openapi";
import { nanoid } from "nanoid";
import { useQuantity, useMaterialTree } from "@/hooks";
import type { RecipeContextValue } from "@/types/recipe";
import type { RecipeContextType } from "./Recipe.context";
import { buildRecipeDiagram } from "./buildRecipeDiagram";
import { recipeSelectionReducer } from "@/reducers/recipeSelectionReducer";

/**
 * Owns the currently edited recipe, its diagram, and quantity updates.
 * The saved craft list remains managed independently by useCraftList.
 */
export const useRecipeState = (value: RecipeContextValue): RecipeContextType => {
	const isFirstRender = useRef(true);

	const [selection, dispatchSelection] = useReducer(recipeSelectionReducer, {
		spec: value.spec,
		tree: value.tree,
	});
	const { spec: craft, tree: recipe } = selection;

	const { quantity, countUp, countDown, set } = useQuantity({
		count: value.quantity.count,
	});

	const { nodes, edges, setTree, setQuantity } = useMaterialTree({
		nodes: value.nodes,
		edges: value.edges,
	});

	// Track the last committed selection and quantity. A selection change builds
	// the diagram once; quantity-only changes reuse the existing node topology.
	const previous = useRef({ craft, recipe, quantity });

	useEffect(() => {
		const before = previous.current;
		previous.current = { craft, recipe, quantity };

		if (!craft || !recipe) {
			return;
		}

		if (before.craft !== craft || before.recipe !== recipe) {
			const diagram = buildRecipeDiagram(craft, recipe, quantity, nanoid());
			setTree(diagram.nodes, diagram.edges);
			return;
		}

		if (before.quantity !== quantity) {
			setQuantity(quantity);
		}
	}, [craft, recipe, quantity, setTree, setQuantity]);

	return {
				value: {
					spec: craft,
					quantity: {
						count: quantity,
					},
					tree: recipe,
					nodes,
					edges,
				},
				action: {
					spec: {
						set: useCallback((craft: Craft) => {
							dispatchSelection({ type: "setSpec", spec: craft });
						}, []),
					},
					tree: {
						set: useCallback((recipe: Recipe) => {
							dispatchSelection({ type: "setTree", tree: recipe });
						}, []),
					},
					quantity: {
						set: set,
						countUp: countUp,
						countDown: countDown,
					},
					clear: useCallback(() => {
						dispatchSelection({ type: "clear" });
						setTree([], []);
					}, [setTree]),
				},
	};
};
