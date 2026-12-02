import { useReducer, useEffect, useCallback, useRef } from "react";
import { Depth } from "@/lib";
import type { Craft, Recipe } from "@/openapi";
import { nanoid } from "nanoid";
import { useQuantity, useMaterialTree } from "@/hooks";
import type { Node } from "@/hooks";
import type { RecipeContextValue } from "@/types/recipe";
import type { RecipeContextType } from "./Recipe.context";
import { parseRecipeTree } from "./parseRecipeTree";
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

	/**
	 * NOTE: recipe treeをレンダリングするuseEffect
	 * 　　　 APIリクエストの結果を保持するstateの更新がトリガーとなって下記の処理が実行される。
	 */
	useEffect(() => {
		const isEmptyData = !craft || !recipe;
		if (isEmptyData) {
			// recipe treeのレンダリングに必要な情報がないときはスキップする
			console.debug("skip drawing tree diagrams. craft or recipe empty.");
			return;
		}

		if (isFirstRender.current) {
			// 最初のレンダリング時はカスタムフックに初期値が設定されてレンダリングされるためスキップ
			console.debug("skip drawing tree diagrams. first render.");
			return;
		}

		console.debug("drawing tree diagrams. change craft or recipe data.");

		/**
		 * APIの情報からrecipe treeの情報を生成しツリーダイアグラムをレンダリングする
		 */

		const depth = {
			x: new Depth(),
			y: new Depth(),
		};

		const root: Node = {
			id: nanoid(),
			type: "childNode",
			data: {
				nodeType: "root",
				itemType: "material",
				itemId: craft.itemId,
				itemName: craft.name,
				pieces: craft.pieces,
				unit: 1,
				quantity: quantity,
				source: "",
				depth: { x: depth.x.getDepth(), y: depth.y.getDepth() },
			},
			position: {
				x: 0,
				y: 0,
			},
		};

		const { nodes, edges } = parseRecipeTree(recipe, root, depth);
		setTree([root, ...nodes], edges);
	}, [craft, recipe, quantity, setTree]);

	/**
	 * NOTE: 作成個数を変更したときの処理
	 */
	useEffect(() => {
		const isEmptyData = !craft || !recipe;
		if (isEmptyData) {
			// recipe treeのレンダリングに必要な情報がないときはスキップする
			console.debug("skip drawing tree diagrams. craft or recipe empty.");
			return;
		}

		if (isFirstRender.current) {
			// 最初のレンダリング時はカスタムフックに初期値が設定されてレンダリングされるためスキップ
			console.debug("skip drawing tree diagrams. first render.");
			return;
		}

		console.debug("drawing tree diagrams. change quantity number.");

		setQuantity(quantity);
	}, [quantity, craft, recipe, setQuantity]);

	useEffect(() => {
		isFirstRender.current = false;
	}, []);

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
