import { Table } from "@mantine/core";
import { MaterialCrystalTableBody } from "./MaterialCrystalTableBody";
import { MaterialCrystalTableHeader } from "./MaterialCrystalTableHeader";
import { NodeDataType, useAggregateItems } from "@/hooks";
import {
	SortField,
	SortState,
	useMaterialCrystalTable,
} from "./useMaterialCrystalTable";
import { useMemo } from "react";
import { sorting } from "@/functions/material";
import { SortIcon } from "@/ui/SortIcon";
import { node } from "@/functions/node";

export type MaterialCrystalTableProps = {
	items: NodeDataType[];
	sort: SortState<SortField>;
};

export const MaterialCrystalTable = (props: MaterialCrystalTableProps) => {
	const { sort, name, quantity } = useMaterialCrystalTable(props.sort);

	const iconSize = "16";
	const iconName = useMemo(() => <SortIcon sort={sort.name} size={iconSize} />, [sort.name]);
	const iconQuantity = useMemo(
		() => <SortIcon sort={sort.quantity} size={iconSize} />,
		[sort.quantity],
	);

	const filterItems = useMemo(() => {
		return props.items.filter(node.filter.crystal);
	}, [props.items]);
	const aggregateItems = useAggregateItems(filterItems);
	const sortedItems = sorting(aggregateItems, sort);

	return (
		<Table stickyHeader stickyHeaderOffset={0}>
			<MaterialCrystalTableHeader
				name={{
					icon: iconName,
					sort: name,
				}}
				quantity={{
					icon: iconQuantity,
					sort: quantity,
				}}
			/>
			<MaterialCrystalTableBody items={sortedItems} />
		</Table>
	);
};

MaterialCrystalTable.displayName = "features/MaterialCrystalTable";
