"use client";

import { useState } from "react";
import { Alert, Button, Group, Paper, Progress, ScrollArea, Stack, Text, Title } from "@mantine/core";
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
  readonly onReturnToPlanning: () => void;
}

/** Presentation-only prototype. The workspace will own plan and persistence. */
export function ProcurementScreen({ materials, acquiredItemIds, hasRegisteredProducts, resetNotice, error, onToggle, onReturnToPlanning }: ProcurementScreenProps) {
  const [view, setView] = useState(initialMaterialListView);
  const acquired = new Set(acquiredItemIds);
  const count = materials.filter(row => acquired.has(row.itemId)).length;
  const visible = selectMaterials(materials, acquired, view);
  return <Paper className={styles.panel}>
    <Stack className={styles.content}>
      <Group justify="space-between" wrap="wrap">
        <Title order={2} size="h4">必要素材</Title>
        {!error && <Text size="xs" role="status">調達済み {count} / {materials.length} 品目</Text>}
      </Group>
      {error ? <Alert color="red" title="必要素材を表示できません">{error}</Alert>
        : !hasRegisteredProducts ? <Stack align="flex-start"><Text c="dimmed">製作品が登録されていません</Text><Button variant="light" onClick={onReturnToPlanning}>計画へ戻る</Button></Stack>
        : materials.length === 0 ? <Text c="dimmed">必要素材はありません</Text>
        : <>
          <Progress value={count / materials.length * 100} aria-label="調達進捗" size="sm" />
          {resetNotice && <Text size="xs" c="dimmed" role="status">製作計画が変更されたため、調達済みチェックをリセットしました。</Text>}
          {count === materials.length && <Text size="xs" role="status">すべての品目の調達が完了しました</Text>}
          <MaterialListControls view={view} onChange={setView} visibleCount={visible.length} />
          <ScrollArea type="auto" scrollbars="y" className={styles.list}>
            {visible.length ? <MaterialList rows={visible} acquired={acquired} sort={view.sort} onSortChange={sort => setView(previous => ({ ...previous, sort }))} onToggle={onToggle} />
              : <Stack align="flex-start"><Text c="dimmed">条件に一致する素材がありません</Text><Button variant="subtle" onClick={() => setView(initialMaterialListView)}>条件を解除</Button></Stack>}
          </ScrollArea>
        </>}
    </Stack>
  </Paper>;
}
