import { memo, useCallback, useMemo, useReducer } from "react";
import { rem, Table } from "@mantine/core";
import type { NodeDataType } from "@/types/materialTree";
import type { SortState } from "@/reducers/toggle-sort";
import { reducer } from "@/reducers/toggle-sort";
import { LabelButton } from "@/ui/LabelButton";
import { ClipBoardCopyInput } from "@/ui/ClipBoardCopyInput";
import { SortIcon } from "@/ui/SortIcon";
import { prepareMaterialItems } from "./prepareMaterialItems";
import type { MaterialKind } from "./prepareMaterialItems";

const CopyInput = memo(ClipBoardCopyInput);
const SortButton = memo(LabelButton);

export type MaterialTableProps = {
  items: NodeDataType[];
  sort: SortState<"name" | "quantity">;
  kind: MaterialKind;
};

export const MaterialTable = ({ items, sort: initialSort, kind }: MaterialTableProps) => {
  const [sort, dispatch] = useReducer(reducer<"name" | "quantity">, initialSort);
  const sortName = useCallback(() => dispatch({ field: "name" }), []);
  const sortQuantity = useCallback(() => dispatch({ field: "quantity" }), []);
  const rows = useMemo(() => prepareMaterialItems(items, kind, sort), [items, kind, sort]);

  return (
    <Table stickyHeader stickyHeaderOffset={0}>
      <Table.Thead>
        <Table.Tr>
          <Table.Th>
            <SortButton label="name" right={<SortIcon sort={sort.name} size="16" />} onClick={sortName} />
          </Table.Th>
          <Table.Th w={rem(120)}>
            <SortButton label="quantity" right={<SortIcon sort={sort.quantity} size="16" />} onClick={sortQuantity} />
          </Table.Th>
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {rows.length === 0 ? (
          <Table.Tr>
            <Table.Td colSpan={3} align="center">No data</Table.Td>
          </Table.Tr>
        ) : rows.map((item) => (
          <Table.Tr key={item.itemId}>
            <Table.Td pt={0} pb={0}>
              <CopyInput size="xs" variant="unstyled" value={item.itemName} />
            </Table.Td>
            <Table.Td pt={0} pb={0}>
              <CopyInput size="xs" variant="unstyled" value={item.quantity.toString()} />
            </Table.Td>
          </Table.Tr>
        ))}
      </Table.Tbody>
    </Table>
  );
};

MaterialTable.displayName = "features/MaterialTable";
