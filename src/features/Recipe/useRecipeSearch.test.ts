// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Craft, Recipe } from "@/openapi";
import { getCraft, getRecipe } from "@/openapi";
import { defaultRecipeContext } from "@/types/recipe";
import { RecipeContext } from "./Recipe.context";
import { useRecipeSearch } from "./useRecipeSearch";

vi.mock("@/openapi", () => ({ getCraft: vi.fn(), getRecipe: vi.fn() }));
vi.mock("@mantine/hooks", () => ({ useDebouncedValue: (value: unknown) => [value] }));

const craft = {
	recipeId: "r1", itemId: "i1", name: "Iron", pieces: 1,
	job: "鍛冶師", craftLevel: 1, itemLevel: 1,
} as Craft;
const recipe = {
	recipeId: "r1", itemId: "i1", job: "鍛冶師", pieces: 1, materials: [],
} as Recipe;

const deferred = <T,>() => {
	let resolve!: (value: T) => void;
	const promise = new Promise<T>((done) => { resolve = done; });
	return { promise, resolve };
};

type SearchHook = ReturnType<typeof useRecipeSearch>;
let current: SearchHook;
const setSpec = vi.fn();
const setTree = vi.fn();
const clear = vi.fn();

const Harness = () => {
	current = useRecipeSearch();
	return null;
};

describe("useRecipeSearch", () => {
	let container: HTMLDivElement;
	let root: ReturnType<typeof createRoot>;

	beforeEach(() => {
		vi.resetAllMocks();
		Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
		container = document.createElement("div");
		document.body.appendChild(container);
		root = createRoot(container);
		act(() => root.render(
			createElement(RecipeContext.Provider, {
				value: {
					value: defaultRecipeContext,
					action: {
						spec: { set: setSpec },
						tree: { set: setTree },
						quantity: { set: vi.fn(), countUp: vi.fn(), countDown: vi.fn() },
						clear,
					},
				},
			}, createElement(Harness)),
		));
	});

	afterEach(() => {
		act(() => root.unmount());
		container.remove();
	});

	it("ignores stale search responses after the query changes", async () => {
		const first = deferred<{ data: Craft[] }>();
		const second = deferred<{ data: Craft[] }>();
		vi.mocked(getCraft).mockReturnValueOnce(first.promise as never).mockReturnValueOnce(second.promise as never);

		act(() => current.onChange("old"));
		act(() => current.onChange("new"));
		expect(getCraft).toHaveBeenCalledTimes(2);

		await act(async () => { second.resolve({ data: [craft] }); await second.promise; });
		expect(current.items).toEqual([craft]);
		await act(async () => { first.resolve({ data: [] }); await first.promise; });
		expect(current.items).toEqual([craft]);
	});

	it("discards a late recipe response after clearing selection", async () => {
		vi.mocked(getCraft).mockResolvedValue({ data: [craft] } as never);
		await act(async () => { current.onChange("Iron"); });
		const pending = deferred<{ data: Recipe }>();
		vi.mocked(getRecipe).mockReturnValueOnce(pending.promise as never);

		let selection!: Promise<boolean>;
		act(() => { selection = current.select("r1"); });
		act(() => current.clear());
		await act(async () => { pending.resolve({ data: recipe }); await selection; });
		expect(setSpec).not.toHaveBeenCalled();
		expect(setTree).not.toHaveBeenCalled();
		expect(clear).toHaveBeenCalledTimes(1);
	});

	it("commits the selected craft and recipe when the request is current", async () => {
		vi.mocked(getCraft).mockResolvedValue({ data: [craft] } as never);
		vi.mocked(getRecipe).mockResolvedValue({ data: recipe } as never);
		await act(async () => { current.onChange("Iron"); });
		let selected = false;
		await act(async () => { selected = await current.select("r1"); });
		expect(selected).toBe(true);
		expect(setSpec).toHaveBeenCalledWith(craft);
		expect(setTree).toHaveBeenCalledWith(recipe);
	});
});
