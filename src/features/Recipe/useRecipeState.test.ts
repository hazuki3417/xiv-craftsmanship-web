// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Craft, Recipe } from "@/openapi";
import { defaultRecipeContext } from "@/types/recipe";
import type { RecipeContextType } from "./Recipe.context";
import { useRecipeState } from "./useRecipeState";

const craft: Craft = {
	recipeId: "recipe-1",
	itemId: "finished",
	name: "Finished",
	pieces: 3,
	job: "鍛冶師",
	craftLevel: 1,
	itemLevel: 1,
};
const recipe: Recipe = {
	recipeId: "recipe-1",
	itemId: "finished",
	pieces: 3,
	job: "鍛冶師",
	materials: [{
		itemId: "material",
		itemName: "Material",
		quantity: 2,
		type: "material",
		recipes: [],
	}],
};

let current: RecipeContextType;
const Harness = () => {
	current = useRecipeState(defaultRecipeContext);
	return null;
};

describe("useRecipeState update pipeline", () => {
	let container: HTMLDivElement;
	let root: ReturnType<typeof createRoot>;

	beforeEach(() => {
		Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
		container = document.createElement("div");
		document.body.appendChild(container);
		root = createRoot(container);
		act(() => root.render(createElement(Harness)));
	});

	afterEach(() => {
		act(() => root.unmount());
		container.remove();
	});

	it("keeps an empty preview on the initial render", () => {
		expect(current.value.nodes).toEqual([]);
		expect(current.value.edges).toEqual([]);
	});

	it("builds on selection, changes quantities without replacing node IDs, and clears", () => {
		act(() => {
			current.action.spec.set(craft);
			current.action.tree.set(recipe);
		});
		expect(current.value.nodes.map((node) => node.data.quantity)).toEqual([1, 2]);
		const nodeIds = current.value.nodes.map((node) => node.id);

		act(() => current.action.quantity.set(5));
		expect(current.value.nodes.map((node) => node.id)).toEqual(nodeIds);
		expect(current.value.nodes.map((node) => node.data.quantity)).toEqual([5, 4]);

		act(() => current.action.clear());
		expect(current.value.spec).toBeNull();
		expect(current.value.tree).toBeNull();
		expect(current.value.nodes).toEqual([]);
		expect(current.value.edges).toEqual([]);
	});
});
