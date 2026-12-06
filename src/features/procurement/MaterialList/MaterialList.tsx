"use client";

import { Box, Checkbox, Group, Text, UnstyledButton } from "@mantine/core";
import { IconArrowDown, IconArrowUp, IconArrowsSort, IconBox, IconDiamond, IconLayersIntersect } from "@tabler/icons-react";
import type { RequiredMaterial } from "@/domain/bom/aggregate";
import { categoryLabels, type MaterialSort } from "../materialListView";
import styles from "../procurement.module.css";

interface Props {
  readonly rows: readonly RequiredMaterial[];
  readonly acquired: ReadonlySet<string>;
  readonly sort: MaterialSort;
  readonly onSortChange: (sort: MaterialSort) => void;
  readonly onToggle: (itemId: string) => void;
}

function SortHeader({ label, field, sort, onSortChange }: { readonly label: string; readonly field: "name" | "quantity"; readonly sort: MaterialSort; readonly onSortChange: (sort: MaterialSort) => void }) {
  const ascending = sort === `${field}Asc`;
  const descending = sort === `${field}Desc`;
  const Icon = ascending ? IconArrowUp : descending ? IconArrowDown : IconArrowsSort;
  return <Box role="columnheader" aria-sort={ascending ? "ascending" : descending ? "descending" : "none"} className={field === "quantity" ? styles.quantityHeader : undefined}>
    <UnstyledButton type="button" className={styles.sortHeader} onClick={() => onSortChange(ascending ? `${field}Desc` : `${field}Asc`)}>
      <Text component="span" size="xs">{label}</Text><Icon size={14} aria-hidden="true" />
    </UnstyledButton>
  </Box>;
}

export function MaterialList({ rows, acquired, sort, onSortChange, onToggle }: Props) {
  return <div role="table" aria-label="必要素材一覧">
    <div role="row" className={styles.tableHeader}>
      <Text role="columnheader" size="xs" c="dimmed" className={styles.checkHeader}><span className={styles.checkHeaderLabel}>調達済み</span></Text>
      <SortHeader label="アイテム名" field="name" sort={sort} onSortChange={onSortChange} />
      <Text role="columnheader" size="xs" c="dimmed" className={styles.categoryHeader}>カテゴリ</Text>
      <SortHeader label="必要数量" field="quantity" sort={sort} onSortChange={onSortChange} />
    </div>
    {rows.map(row => {
      const done = acquired.has(row.itemId);
      const Icon = row.category === "crystal" ? IconDiamond : row.category === "intermediate" ? IconLayersIntersect : IconBox;
      return <div role="row" key={row.itemId} className={styles.materialRow}>
        <Box role="cell"><Checkbox aria-label={row.itemName + "を調達済みにする"} checked={done} onChange={() => onToggle(row.itemId)} /></Box>
        <Group role="cell" gap="xs" wrap="nowrap" className={styles.itemName}>
          <Box className={styles.placeholderIcon} aria-hidden="true"><Icon size={18} /></Box>
          <Text c={done ? "dimmed" : undefined} className={styles.nameText}>{row.itemName}</Text>
        </Group>
        <Text role="cell" size="xs" c="dimmed" className={styles.category}>{categoryLabels[row.category]}</Text>
        <Text role="cell" ta="right" className={styles.quantity} c={done ? "dimmed" : undefined}>{row.quantity.toLocaleString("ja-JP")}</Text>
      </div>;
    })}
  </div>;
}
