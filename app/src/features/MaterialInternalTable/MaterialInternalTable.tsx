import { Table } from "@mantine/core";
import { MaterialInternalTableBody } from "./MaterialInternalTableBody";
import { MaterialInternalTableHeader } from "./MaterialInternalTableHeader";
import { NodeDataType, useAggregateItems } from "@/hooks";
import {
	SortField,
	SortState,
	useMaterialInternalTable,
} from "./useMaterialInternalTable";
import { useMemo } from "react";
import { sorting } from "@/functions/material";
import { SortIcon } from "@/ui/SortIcon";
import { node } from "@/functions/node";

export type MaterialInternalTableProps = {
	items: NodeDataType[];
	sort: SortState<SortField>;
};

export const MaterialInternalTable = (props: MaterialInternalTableProps) => {
	const { sort, name, quantity } = useMaterialInternalTable(props.sort);

	const iconSize = "16";
	const iconName = useMemo(() => <SortIcon sort={sort.name} size={iconSize} />, [sort.name]);
	const iconQuantity = useMemo(
		() => <SortIcon sort={sort.quantity} size={iconSize} />,
		[sort.quantity],
	);

	const filterItems = useMemo(() => {
		return props.items.filter(node.filter.internal);
	}, [props.items]);
	const aggregateItems = useAggregateItems(filterItems);
	const sortedItems = sorting(aggregateItems, sort);

	return (
		<Table stickyHeader stickyHeaderOffset={0}>
			<MaterialInternalTableHeader
				name={{
					icon: iconName,
					sort: name,
				}}
				quantity={{
					icon: iconQuantity,
					sort: quantity,
				}}
			/>
			<MaterialInternalTableBody items={sortedItems} />
		</Table>
	);
};

MaterialInternalTable.displayName = "features/MaterialInternalTable";
