"use client";

import type { Ref } from "react";
import { Box, Checkbox, ScrollArea, Text, UnstyledButton } from "@mantine/core";
import { IconArrowDown, IconArrowUp, IconArrowsSort } from "@tabler/icons-react";
import type { RequiredMaterial } from "@/domain/bom/aggregate";
import { CopyIconButton } from "@/ui/CopyIconButton/CopyIconButton";
import { categoryLabels, nextMaterialSort, type MaterialListView, type MaterialSort, type MaterialSortField } from "../materialListView";
import styles from "../procurement.module.css";

interface Props {
  readonly rows: readonly RequiredMaterial[];
  readonly viewportRef?: Ref<HTMLDivElement>;
  readonly acquired: ReadonlySet<string>;
  readonly view: MaterialListView;
  readonly disabled: boolean;
  readonly emptyState: { readonly kind: "error" | "empty"; readonly message: string };
  readonly onViewChange: (view: MaterialListView) => void;
  readonly onToggle: (itemId: string) => void;
}

function SortHeader({ label, field, sort, disabled, onSortChange }: {
  readonly label: string;
  readonly field: MaterialSortField;
  readonly sort: MaterialSort;
  readonly disabled: boolean;
  readonly onSortChange: (sort: MaterialSort) => void;
}) {
  const ascending = sort === `${field}Asc`;
  const descending = sort === `${field}Desc`;
  const Icon = ascending ? IconArrowUp : descending ? IconArrowDown : IconArrowsSort;
  const headerClass = field === "quantity" ? styles.quantityHeader : field === "category" ? styles.categoryHeader : styles.nameHeader;
  return <Box role="columnheader" aria-sort={ascending ? "ascending" : descending ? "descending" : "none"} className={headerClass}>
    <UnstyledButton type="button" disabled={disabled} className={styles.sortHeader} onClick={() => onSortChange(nextMaterialSort(sort, field))}>
      <Text component="span" size="xs">{label}</Text><Icon size={14} aria-hidden="true" />
    </UnstyledButton>
  </Box>;
}

export function MaterialList({ rows, viewportRef, acquired, view, disabled, emptyState, onViewChange, onToggle }: Props) {
  const sortProps = { sort: view.sort, disabled, onSortChange: (sort: MaterialSort) => onViewChange({ ...view, sort }) };
  return (
    // biome-ignore lint/a11y/useSemanticElements: Responsive CSS grid table with independently scrolling body requires non-native table layout.
    <div role="table" aria-label="必要素材一覧" className={styles.list}>
    {/* biome-ignore lint/a11y/useSemanticElements: Responsive CSS grid table with independently scrolling body requires non-native table layout. */}
    <div role="row" tabIndex={-1} className={styles.tableHeader}>
      <Box role="columnheader" aria-label="調達済み" className={styles.checkHeader} />
      <SortHeader label="アイテム名" field="name" {...sortProps} />
      <SortHeader label="カテゴリ" field="category" {...sortProps} />
      <SortHeader label="必要数量" field="quantity" {...sortProps} />
    </div>
    <ScrollArea type="auto" scrollbars="y" scrollbarSize="var(--procurement-scrollbar-size)" offsetScrollbars="y" viewportRef={viewportRef} viewportProps={{ role: "region", "aria-label": "必要素材のスクロール領域", tabIndex: 0 }} className={styles.listBody}>
    {/* biome-ignore lint/a11y/useSemanticElements: Responsive CSS grid table with independently scrolling body requires non-native table layout. */}
    <div role="rowgroup">
      {rows.length === 0 && (
        // biome-ignore lint/a11y/useSemanticElements: Grid table row maintains the same layout in the empty state.
        <div role="row" tabIndex={-1}>
          {/* biome-ignore lint/a11y/useSemanticElements: Responsive CSS grid table with independently scrolling body requires non-native table layout. */}
          <div role="cell" aria-colspan={4} className={styles.emptyRow}>
            <Text size="sm" ta="center" c={emptyState.kind === "error" ? "red" : "dimmed"} role={emptyState.kind === "error" ? "alert" : "status"}>
              {emptyState.message}
            </Text>
          </div>
        </div>
      )}
    {rows.map(row => {
      const done = acquired.has(row.itemId);
      return (
      // biome-ignore lint/a11y/useSemanticElements: Grid row supports the responsive two-line compact layout.
      <div role="row" tabIndex={-1} key={row.itemId} className={styles.materialRow}>
        <Box role="cell"><Checkbox aria-label={`${row.itemName}を調達済みにする`} checked={done} disabled={disabled} onChange={() => onToggle(row.itemId)} /></Box>
        {/* biome-ignore lint/a11y/useSemanticElements: Responsive CSS grid table with independently scrolling body requires non-native table layout. */}
        <div role="cell" className={styles.itemName}>
          <Text c={done ? "dimmed" : undefined} className={styles.copyValue}>{row.itemName}</Text>
          <CopyIconButton value={row.itemName} label={`${row.itemName}のアイテム名をコピー`} disabled={disabled} />
        </div>
        <Text role="cell" size="xs" c="dimmed" className={styles.category}>{categoryLabels[row.category]}</Text>
        {/* biome-ignore lint/a11y/useSemanticElements: Responsive CSS grid table with independently scrolling body requires non-native table layout. */}
        <div role="cell" className={styles.quantity}>
          <Text ta="right" c={done ? "dimmed" : undefined} className={styles.copyValue}>{row.quantity.toLocaleString("ja-JP")}</Text>
          <CopyIconButton value={String(row.quantity)} label={`${row.itemName}の必要数量をコピー`} disabled={disabled} />
        </div>
      </div>);
    })}
    </div>
    </ScrollArea>
  </div>);
}
