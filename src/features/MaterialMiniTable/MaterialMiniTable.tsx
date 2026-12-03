import type { NodeDataType } from "@/types/materialTree";
import type { SortState } from "@/reducers/toggle-sort";
import { MaterialTable } from "@/features/MaterialTable/MaterialTable";

export type MaterialMiniTableProps = {
  items: NodeDataType[];
  sort: SortState<"name" | "quantity">;
};

export const MaterialMiniTable = ({ items, sort }: MaterialMiniTableProps) => (
  <MaterialTable items={items} sort={sort} kind="all" />
);
MaterialMiniTable.displayName = "features/MaterialMiniTable";
