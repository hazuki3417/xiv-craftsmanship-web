import { IconArrowsSort, IconSortAscending, IconSortDescending } from "@tabler/icons-react";
import type { SortType } from "@/reducers/toggle-sort";

export type SortIconProps = { sort: SortType; size: string };

export const SortIcon = ({ sort, size }: SortIconProps) => {
	if (sort === "ascending") return <IconSortAscending size={size} />;
	if (sort === "descending") return <IconSortDescending size={size} />;
	return <IconArrowsSort size={size} />;
};
