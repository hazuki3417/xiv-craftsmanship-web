"use client";

import { useState } from "react";
import { Group, Paper, Progress, ScrollArea, Stack, Text, Title } from "@mantine/core";
import { IconAlertCircle, IconCircleCheck, IconInfoCircle } from "@tabler/icons-react";
import type { RequiredMaterial } from "@/domain/bom/aggregate";
import { initialMaterialListView, selectMaterials } from "./materialListView";
import { MaterialList } from "./MaterialList/MaterialList";
import { MaterialListControls } from "./MaterialListControls/MaterialListControls";
import styles from "./procurement.module.css";

export interface ProcurementScreenProps {
  readonly materials: readonly RequiredMaterial[];
  readonly acquiredItemIds: readonly string[];
  readonly hasRegisteredProducts: boolean;
  readonly resetNotice?: boolean;
  readonly error?: string;
  readonly onToggle: (itemId: string) => void;
}

/** Presentation-only prototype. The workspace will own plan and persistence. */
export function ProcurementScreen({ materials, acquiredItemIds, hasRegisteredProducts, resetNotice, error, onToggle }: ProcurementScreenProps) {
  const [view, setView] = useState(initialMaterialListView);
  const acquired = new Set(acquiredItemIds);
  const count = materials.filter(row => acquired.has(row.itemId)).length;
  const unavailable = !!error || !hasRegisteredProducts || materials.length === 0;
  const visible = unavailable ? [] : selectMaterials(materials, acquired, view);
  const total = hasRegisteredProducts ? materials.length : 0;
  const completed = hasRegisteredProducts ? count : 0;
  const progress = total > 0 ? completed / total * 100 : 0;
  return <Paper className={styles.panel}>
    <Stack className={styles.content}>
      <Group justify="space-between" wrap="wrap">
        <Title order={2} size="h4">必要素材</Title>
        <Text size="xs" role="status">調達済み {error ? "-" : completed} / {error ? "-" : total} 品目</Text>
      </Group>
      {error ? <Progress.Root size="sm" role="progressbar" aria-label="調達進捗" aria-valuetext="算出できません" />
        : <Progress value={progress} aria-label="調達進捗" size="sm" />}
      <MaterialListControls view={view} onChange={setView} disabled={unavailable} />
      <ScrollArea type="auto" scrollbars="y" className={styles.list}>
        <MaterialList
          rows={visible}
          acquired={acquired}
          sort={view.sort}
          disabled={unavailable}
          onSortChange={sort => setView(previous => ({ ...previous, sort }))}
          onToggle={onToggle}
          notice={!unavailable && completed === total ? (
            <Group gap="xs" wrap="nowrap" align="flex-start" c="green" role="status">
              <IconCircleCheck size={16} aria-hidden="true" style={{ flexShrink: 0 }} />
              <Text size="xs" c="green">すべての品目の調達が完了しました</Text>
            </Group>
          ) : !unavailable && resetNotice ? (
            <Group gap="xs" wrap="nowrap" align="flex-start" c="dimmed" role="status">
              <IconInfoCircle size={16} aria-hidden="true" style={{ flexShrink: 0 }} />
              <Text size="xs" c="dimmed">製作計画が変更されたため、調達済みチェックをリセットしました。</Text>
            </Group>
          ) : undefined}
          emptyContent={error ? (
            <Group gap="xs" wrap="nowrap" align="flex-start" c="red" role="alert">
              <IconAlertCircle size={16} aria-hidden="true" style={{ flexShrink: 0 }} />
              <Text size="xs" c="red">{error}</Text>
            </Group>
          ) : (
            <Text c="dimmed" role="status">
              {!hasRegisteredProducts ? "製作品が登録されていません"
                : materials.length === 0 ? "必要素材はありません"
                : "条件に一致する素材がありません"}
            </Text>
          )}
        />
      </ScrollArea>
    </Stack>
  </Paper>;
}
