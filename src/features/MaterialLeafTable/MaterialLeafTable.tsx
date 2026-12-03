import type { NodeDataType } from "@/types/materialTree";
import type { SortState } from "@/reducers/toggle-sort";
import { MaterialTable } from "@/features/MaterialTable/MaterialTable";

export type MaterialLeafTableProps = {
  items: NodeDataType[];
  sort: SortState<"name" | "quantity">;
};

export const MaterialLeafTable = ({ items, sort }: MaterialLeafTableProps) => (
  <MaterialTable items={items} sort={sort} kind="leaf" />
);
MaterialLeafTable.displayName = "features/MaterialLeafTable";
