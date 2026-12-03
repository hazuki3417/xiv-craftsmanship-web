import type { NodeDataType } from "@/types/materialTree";
import type { SortState } from "@/reducers/toggle-sort";
import { MaterialTable } from "@/features/MaterialTable/MaterialTable";

export type MaterialInternalTableProps = {
  items: NodeDataType[];
  sort: SortState<"name" | "quantity">;
};

export const MaterialInternalTable = ({ items, sort }: MaterialInternalTableProps) => (
  <MaterialTable items={items} sort={sort} kind="internal" />
);
MaterialInternalTable.displayName = "features/MaterialInternalTable";
