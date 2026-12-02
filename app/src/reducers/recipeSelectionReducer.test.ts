import { describe, expect, it } from "vitest";
import type { Craft, Recipe } from "@/openapi";
import { recipeSelectionReducer } from "./recipeSelectionReducer";

const craft = { recipeId: "r1", itemId: "i1", name: "item", pieces: 1, job: "鍛冶師", craftLevel: 1, itemLevel: 1 } as Craft;
const recipe = { recipeId: "r1", itemId: "i1", job: "鍛冶師", pieces: 1, materials: [] } as Recipe;

describe("recipeSelectionReducer", () => {
	it("updates the craft spec without changing the selected recipe tree", () => {
		const initial = { spec: null, tree: recipe };
		const next = recipeSelectionReducer(initial, { type: "setSpec", spec: craft });
		expect(next).toEqual({ spec: craft, tree: recipe });
		expect(initial.spec).toBeNull();
	});

	it("updates the recipe tree without changing the craft spec", () => {
		const initial = { spec: craft, tree: null };
		const next = recipeSelectionReducer(initial, { type: "setTree", tree: recipe });
		expect(next).toEqual({ spec: craft, tree: recipe });
		expect(initial.tree).toBeNull();
	});

	it("clears spec and tree together without mutating the previous state", () => {
		const initial = { spec: craft, tree: recipe };
		const next = recipeSelectionReducer(initial, { type: "clear" });
		expect(next).toEqual({ spec: null, tree: null });
		expect(initial).toEqual({ spec: craft, tree: recipe });
	});

	it("preserves identity for no-op updates", () => {
		const state = { spec: craft, tree: recipe };
		expect(recipeSelectionReducer(state, { type: "setSpec", spec: craft })).toBe(state);
		expect(recipeSelectionReducer(state, { type: "setTree", tree: recipe })).toBe(state);
		const empty = { spec: null, tree: null };
		expect(recipeSelectionReducer(empty, { type: "clear" })).toBe(empty);
	});
});
