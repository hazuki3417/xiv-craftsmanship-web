import { Table } from "@mantine/core";
import { MaterialLeafTableBody } from "./MaterialLeafTableBody";
import { MaterialLeafTableHeader } from "./MaterialLeafTableHeader";
import { NodeDataType, useAggregateItems } from "@/hooks";
import {
	SortField,
	SortState,
	useMaterialLeafTable,
} from "./useMaterialLeafTable";
import { useMemo } from "react";
import { sorting } from "@/functions/material";
import { SortIcon } from "@/ui/SortIcon";
import { node } from "@/functions/node";

export type MaterialLeafTableProps = {
	items: NodeDataType[];
	sort: SortState<SortField>;
};

export const MaterialLeafTable = (props: MaterialLeafTableProps) => {
	const { sort, name, quantity } = useMaterialLeafTable(props.sort);

	const iconSize = "16";
	const iconName = useMemo(() => <SortIcon sort={sort.name} size={iconSize} />, [sort.name]);
	const iconQuantity = useMemo(
		() => <SortIcon sort={sort.quantity} size={iconSize} />,
		[sort.quantity],
	);

	const filterItems = useMemo(() => {
		return props.items.filter(node.filter.leaf);
	}, [props.items]);
	const aggregateItems = useAggregateItems(filterItems);
	const sortedItems = sorting(aggregateItems, sort);

	return (
		<Table stickyHeader stickyHeaderOffset={0}>
			<MaterialLeafTableHeader
				name={{
					icon: iconName,
					sort: name,
				}}
				quantity={{
					icon: iconQuantity,
					sort: quantity,
				}}
			/>
			<MaterialLeafTableBody items={sortedItems} />
		</Table>
	);
};

MaterialLeafTable.displayName = "features/MaterialLeafTable";
