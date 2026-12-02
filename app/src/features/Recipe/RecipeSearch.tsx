import { useCallback, useEffect, memo } from "react";
import { Combobox, useCombobox } from "@mantine/core";
import type { InputProps } from "@mantine/core";
import { RecipeSearchBox } from "./RecipeSearchBox";
import { RecipeSearchDropdown } from "./RecipeSearchDropdown";
import { useRecipeSearch } from "./useRecipeSearch";

const MemorizeRecipeSearchBox = memo(RecipeSearchBox);
const MemorizeRecipeSearchDropdown = memo(RecipeSearchDropdown);

export type RecipeSearchProps = Pick<InputProps, "style">;

export const RecipeSearch = ({ style }: RecipeSearchProps) => {
	const combobox = useCombobox();
	const { search, items, loading, onChange, clear, select } = useRecipeSearch();

	const onOptionSubmit = useCallback((recipeId: string) => {
		void select(recipeId);
		combobox.closeDropdown();
	}, [select, combobox.closeDropdown]);

	const onCloseDropdown = useCallback(() => {
		combobox.closeDropdown();
	}, [combobox.closeDropdown]);

	const onSearchChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
		onChange(event.target.value);
	}, [onChange]);

	const onClear = useCallback(() => {
		clear();
		combobox.closeDropdown();
	}, [clear, combobox.closeDropdown]);

	useEffect(() => {
		if (search === "") combobox.closeDropdown();
		else if (loading || items.length > 0) combobox.openDropdown();
	}, [search, loading, items, combobox.closeDropdown, combobox.openDropdown]);

	return (
		<Combobox size="xs" store={combobox} onOptionSubmit={onOptionSubmit}>
			<MemorizeRecipeSearchBox
				style={style}
				loading={loading}
				value={search}
				onBlur={onCloseDropdown}
				onChange={onSearchChange}
				onClear={onClear}
			/>
			<MemorizeRecipeSearchDropdown items={items} />
		</Combobox>
	);
};
