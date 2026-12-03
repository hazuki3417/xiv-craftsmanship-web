import type { NodeDataType } from "@/types/materialTree";
import type { SortState } from "@/reducers/toggle-sort";
import { MaterialTable } from "@/features/MaterialTable/MaterialTable";

export type MaterialCrystalTableProps = {
  items: NodeDataType[];
  sort: SortState<"name" | "quantity">;
};

export const MaterialCrystalTable = ({ items, sort }: MaterialCrystalTableProps) => (
  <MaterialTable items={items} sort={sort} kind="crystal" />
);
MaterialCrystalTable.displayName = "features/MaterialCrystalTable";
