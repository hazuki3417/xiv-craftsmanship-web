import { Table } from "@mantine/core";
import { MaterialMiniTableBody } from "./MaterialMiniTableBody";
import { MaterialMiniTableHeader } from "./MaterialMiniTableHeader";
import { NodeDataType } from "@/hooks";
import {
	SortField,
	SortState,
	useMaterialMiniTable,
} from "./useMaterialMiniTable";
import { useMemo } from "react";
import { sorting } from "@/functions/material";
import { SortIcon } from "@/ui/SortIcon";
import { useAggregateItems } from "@/hooks/useAggregateItems";

export type MaterialMiniTableProps = {
	items: NodeDataType[];
	sort: SortState<SortField>;
};

export const MaterialMiniTable = (props: MaterialMiniTableProps) => {
	const { sort, name, quantity } = useMaterialMiniTable(props.sort);

	const iconSize = "16";
	const iconName = useMemo(() => <SortIcon sort={sort.name} size={iconSize} />, [sort.name]);
	const iconQuantity = useMemo(
		() => <SortIcon sort={sort.quantity} size={iconSize} />,
		[sort.quantity],
	);

	const aggregateItems = useAggregateItems(props.items);
	const sortedItems = sorting(aggregateItems, sort);

	return (
		<Table stickyHeader stickyHeaderOffset={0}>
			<MaterialMiniTableHeader
				name={{
					icon: iconName,
					sort: name,
				}}
				quantity={{
					icon: iconQuantity,
					sort: quantity,
				}}
			/>
			<MaterialMiniTableBody items={sortedItems} />
		</Table>
	);
};

MaterialMiniTable.displayName = "features/MaterialMiniTable";
