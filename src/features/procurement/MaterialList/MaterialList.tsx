"use client";

import { Box, Checkbox, Group, Text } from "@mantine/core";
import { IconBox, IconDiamond, IconLayersIntersect } from "@tabler/icons-react";
import type { RequiredMaterial } from "@/domain/bom/aggregate";
import { categoryLabels } from "../materialListView";
import styles from "../procurement.module.css";

interface Props {
  readonly rows: readonly RequiredMaterial[];
  readonly acquired: ReadonlySet<string>;
  readonly onToggle: (itemId: string) => void;
}

export function MaterialList({ rows, acquired, onToggle }: Props) {
  return <div role="table" aria-label="必要素材一覧">
    <div role="row" className={styles.tableHeader}>
      <Text role="columnheader" size="xs" c="dimmed">調達済み</Text>
      <Text role="columnheader" size="xs" c="dimmed">アイテム名</Text>
      <Text role="columnheader" size="xs" c="dimmed" className={styles.categoryHeader}>カテゴリ</Text>
      <Text role="columnheader" size="xs" c="dimmed" ta="right">必要数量</Text>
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
