import { useCallback, useEffect, useRef, useState } from "react";
import { useDebouncedValue } from "@mantine/hooks";
import { getCraft, getRecipe } from "@/openapi";
import type { Craft } from "@/openapi";
import { useRecipe } from "./Recipe.context";

type SearchState = {
	value: string;
	isOnChange: boolean;
};

type SearchResults = {
	loading: boolean;
	items: Craft[];
};

/** Search and selection requests must never commit stale responses. */
export const useRecipeSearch = () => {
	const { value, action } = useRecipe();
	const [search, setSearch] = useState<SearchState>({
		value: value.spec?.name || "",
		isOnChange: false,
	});
	const [results, setResults] = useState<SearchResults>({
		loading: false,
		items: [],
	});
	const [debouncedSearch] = useDebouncedValue(search, 500);
	const queryVersion = useRef(0);
	const selectionVersion = useRef(0);

	const onChange = useCallback((text: string) => {
		queryVersion.current += 1;
		selectionVersion.current += 1;
		setSearch({ value: text, isOnChange: true });
		setResults({ loading: false, items: [] });
	}, []);

	const clear = useCallback(() => {
		queryVersion.current += 1;
		selectionVersion.current += 1;
		setSearch({ value: "", isOnChange: false });
		setResults({ loading: false, items: [] });
		action.clear();
	}, [action.clear]);

	useEffect(() => {
		if (!debouncedSearch.isOnChange || !debouncedSearch.value.trim()) {
			return;
		}
		const version = ++queryVersion.current;
		setResults({ loading: true, items: [] });
		getCraft({ name: debouncedSearch.value })
			.then((response) => {
				if (queryVersion.current !== version) return;
				setResults({ loading: false, items: response.data ?? [] });
			})
			.catch((error) => {
				if (queryVersion.current !== version) return;
				console.error(error);
				setResults({ loading: false, items: [] });
			});
		return () => {
			queryVersion.current += 1;
		};
	}, [debouncedSearch]);

	const select = useCallback(async (recipeId: string): Promise<boolean> => {
		const craft = results.items.find((item) => item.recipeId === recipeId);
		if (!craft) return false;

		const version = ++selectionVersion.current;
		queryVersion.current += 1;
		setSearch({ value: craft.name, isOnChange: false });
		setResults({ loading: false, items: [] });

		try {
			const response = await getRecipe(craft.recipeId);
			if (selectionVersion.current !== version) return false;
			if (!response.data) {
				console.error("response data not found");
				return false;
			}
			action.spec.set(craft);
			action.tree.set(response.data);
			return true;
		} catch (error) {
			if (selectionVersion.current === version) console.error(error);
			return false;
		}
	}, [results.items, action.spec.set, action.tree.set]);

	// Cleanup also invalidates outstanding selection requests on unmount.
	useEffect(() => () => {
		selectionVersion.current += 1;
		queryVersion.current += 1;
	}, []);

	return { search: search.value, items: results.items, loading: results.loading, onChange, clear, select };
};
