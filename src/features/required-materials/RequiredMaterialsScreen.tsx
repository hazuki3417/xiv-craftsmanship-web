"use client";

import { useState } from "react";
import {
  Alert, Button, Checkbox, Divider, Group, Progress, SegmentedControl, Select,
  Stack, Text, TextInput, Title,
} from "@mantine/core";
import type { ItemCategory } from "@/domain/bom/model";
import type { PlanningWorkspace } from "@/features/workspace/usePlanningWorkspace";
import { defaultMaterialListCriteria, selectMaterialList, type ProgressFilter, type SortKey } from "./listSelectors";
import styles from "./requiredMaterials.module.css";

const categories: { value: ItemCategory; label: string }[] = [
  { value: "intermediate", label: "中間素材" },
  { value: "leaf", label: "末端素材" },
  { value: "crystal", label: "クリスタル" },
];

export function RequiredMaterialsScreen({
  workspace, onGoToPlanning,
}: { readonly workspace: PlanningWorkspace; readonly onGoToPlanning: () => void }) {
  const [criteria, setCriteria] = useState(defaultMaterialListCriteria);
  const { state, plans, dispatch, calculationError } = workspace;
  const view = selectMaterialList(plans, state.acquiredItemIds, criteria);
  const updateCategories = (category: ItemCategory, checked: boolean) => {
    setCriteria((previous) => ({
      ...previous,
      categories: checked
        ? [...previous.categories, category]
        : previous.categories.filter((value) => value !== category),
    }));
  };
  if (calculationError?.startsWith("登録済み")) {
    return (
      <Alert color="red">BOMを正しく計算できないため、必要素材の一覧と進捗は表示できません。
      </Alert>
    );
  }
  if (state.registered.length === 0) {
    return (
      <Stack align="flex-start">
        <Stack align="flex-start">
          <Title order={2} size="h3">必要素材はまだありません</Title>
          <Text c="dimmed">製作計画に製作品を登録すると、必要な素材と数量がここに表示されます。</Text>
          <Button onClick={onGoToPlanning}>製作計画へ</Button>
        </Stack>
      </Stack>
    );
  }
  return (
    <Stack gap="lg">
      <Stack gap="sm">
        <Stack gap="md">
          <Group justify="space-between">
            <Title order={2} size="h3">調達の進捗</Title>
            <Text size="sm">{view.acquiredCount} / {view.totalCount} 品目</Text>
          </Group>
          <Progress
            value={view.totalCount > 0 ? 100 * view.acquiredCount / view.totalCount : 0}
            aria-label="調達済み品目の割合"
          />
          {view.totalCount > 0 && view.acquiredCount === view.totalCount && (
            <Text c="green" fw={500}>すべての必要素材が調達済みです。</Text>
          )}
          <Text size="sm" c="dimmed">希望数量や製作レシピを変更すると、調達済みチェックは全解除されます。</Text>
        </Stack>
      </Stack>
      <Stack gap="sm">
        <Stack gap="md">
          <div className={styles.filters}>
            <TextInput
              label="素材名で検索"
              value={criteria.search}
              onChange={(event) => setCriteria((old) => ({ ...old, search: event.currentTarget.value }))}
              placeholder="アイテム名"
            />
            <Select
              label="並び替え"
              allowDeselect={false}
              value={criteria.sort}
              onChange={(value) => {
                if (value) setCriteria((old) => ({ ...old, sort: value as SortKey }));
              }}
              data={[
                { value: "name-asc", label: "名称 昇順" },
                { value: "name-desc", label: "名称 降順" },
                { value: "quantity-asc", label: "必要数量 昇順" },
                { value: "quantity-desc", label: "必要数量 降順" },
              ]}
            />
          </div>
          <Stack gap="xs">
            <Text size="sm" fw={500}>調達状況</Text>
            <SegmentedControl
              fullWidth
              value={criteria.progress}
              data={[
                { value: "all", label: "すべて" },
                { value: "unacquired", label: "未調達" },
                { value: "acquired", label: "調達済み" },
              ]}
              onChange={(value) => setCriteria((old) => ({ ...old, progress: value as ProgressFilter }))}
            />
          </Stack>
          <div>
            <Text size="sm" fw={500} mb="xs">素材の種類（未選択ですべて表示）</Text>
            <Group gap="lg" wrap="wrap">
              {categories.map((category) => (
                <Checkbox
                  key={category.value}
                  checked={criteria.categories.includes(category.value)}
                  label={category.label}
                  onChange={(event) => updateCategories(category.value, event.currentTarget.checked)}
                />
              ))}
            </Group>
          </div>
          <Group justify="flex-end">
            <Button variant="subtle" size="xs" onClick={() => setCriteria(defaultMaterialListCriteria())}>
              絞り込みを解除
            </Button>
          </Group>
        </Stack>
      </Stack>
      <Divider />
      <Stack gap="sm">
        <Stack gap="xs">
          <Title order={2} size="h4">必要素材一覧</Title>
          {view.rows.map((row) => (
            <div className={styles.materialRow} key={row.itemId}>
              <Checkbox
                checked={row.acquired}
                onChange={() => dispatch({
                  type: "toggleAcquired",
                  itemId: row.itemId,
                  availableItemIds: selectMaterialList(plans, [], defaultMaterialListCriteria()).rows.map((item) => item.itemId),
                })}
                aria-label={`${row.itemName}の調達済みチェック`}
              />
              <div className={styles.materialInfo}>
                <Text fw={500}>{row.itemName}</Text>
                <Text size="xs" c="dimmed">{categories.find((item) => item.value === row.category)?.label}</Text>
              </div>
              <Text className={styles.materialQuantity}>× {row.quantity.toLocaleString("ja-JP")}</Text>
            </div>
          ))}
          {view.rows.length === 0 && (
            <Text c="dimmed" py="md">
              条件に一致する素材はありません。絞り込みを変更してください。
            </Text>
          )}
        </Stack>
      </Stack>
    </Stack>
  );
}
