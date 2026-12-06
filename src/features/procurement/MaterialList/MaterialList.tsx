"use client";

import { Box, Checkbox, Text, UnstyledButton } from "@mantine/core";
import { IconArrowDown, IconArrowUp, IconArrowsSort } from "@tabler/icons-react";
import type { RequiredMaterial } from "@/domain/bom/aggregate";
import { CopyIconButton } from "@/ui/CopyIconButton/CopyIconButton";
import { categoryLabels, type MaterialSort } from "../materialListView";
import styles from "../procurement.module.css";

interface Props {
  readonly rows: readonly RequiredMaterial[];
  readonly acquired: ReadonlySet<string>;
  readonly sort: MaterialSort;
  readonly disabled: boolean;
  readonly emptyState: { readonly kind: "error" | "empty"; readonly message: string };
  readonly onSortChange: (sort: MaterialSort) => void;
  readonly onToggle: (itemId: string) => void;
}

function SortHeader({ label, field, sort, disabled, onSortChange }: { readonly label: string; readonly field: "name" | "quantity"; readonly sort: MaterialSort; readonly disabled: boolean; readonly onSortChange: (sort: MaterialSort) => void }) {
  const ascending = sort === `${field}Asc`;
  const descending = sort === `${field}Desc`;
  const Icon = ascending ? IconArrowUp : descending ? IconArrowDown : IconArrowsSort;
  return <Box role="columnheader" aria-sort={ascending ? "ascending" : descending ? "descending" : "none"} className={field === "quantity" ? styles.quantityHeader : undefined}>
    <UnstyledButton type="button" disabled={disabled} className={styles.sortHeader} onClick={() => onSortChange(ascending ? `${field}Desc` : `${field}Asc`)}>
      <Text component="span" size="xs">{label}</Text><Icon size={14} aria-hidden="true" />
    </UnstyledButton>
  </Box>;
}

export function MaterialList({ rows, acquired, sort, disabled, emptyState, onSortChange, onToggle }: Props) {
  return <div role="table" aria-label="必要素材一覧">
    <div role="row" className={styles.tableHeader}>
      <Text role="columnheader" size="xs" c="dimmed" className={styles.checkHeader}><span className={styles.checkHeaderLabel}>調達済み</span></Text>
      <SortHeader label="アイテム名" field="name" sort={sort} disabled={disabled} onSortChange={onSortChange} />
      <Text role="columnheader" size="xs" c="dimmed" className={styles.categoryHeader}>カテゴリ</Text>
      <SortHeader label="必要数量" field="quantity" sort={sort} disabled={disabled} onSortChange={onSortChange} />
    </div>
    <div role="rowgroup">
      {rows.length === 0 && (
        <div role="row">
          <div role="cell" aria-colspan={4} className={styles.emptyRow}>
            <Text size="sm" ta="center" c={emptyState.kind === "error" ? "red" : "dimmed"} role={emptyState.kind === "error" ? "alert" : "status"}>
              {emptyState.message}
            </Text>
          </div>
        </div>
      )}
    {rows.map(row => {
      const done = acquired.has(row.itemId);
      return <div role="row" key={row.itemId} className={styles.materialRow}>
        <Box role="cell"><Checkbox aria-label={row.itemName + "を調達済みにする"} checked={done} disabled={disabled} onChange={() => onToggle(row.itemId)} /></Box>
        <div role="cell" className={styles.itemName}>
          <Text c={done ? "dimmed" : undefined} className={styles.copyValue}>{row.itemName}</Text>
          <CopyIconButton value={row.itemName} label={row.itemName + "のアイテム名をコピー"} tooltip="アイテム名をコピー" disabled={disabled} />
        </div>
        <Text role="cell" size="xs" c="dimmed" className={styles.category}>{categoryLabels[row.category]}</Text>
        <div role="cell" className={styles.quantity}>
          <Text ta="right" c={done ? "dimmed" : undefined} className={styles.copyValue}>{row.quantity.toLocaleString("ja-JP")}</Text>
          <CopyIconButton value={String(row.quantity)} label={row.itemName + "の必要数量をコピー"} tooltip="必要数量をコピー" disabled={disabled} />
        </div>
      </div>;
    })}
    </div>
  </div>;
}
