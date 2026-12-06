"use client";

import { Button, Chip, Group, SegmentedControl, Select, Stack, Text, TextInput } from "@mantine/core";
import { IconSearch } from "@tabler/icons-react";
import type { ItemCategory } from "@/domain/bom/model";
import { categoryLabels, initialMaterialListView, type MaterialListView, type MaterialSort, type ProgressFilter } from "../materialListView";
import styles from "../procurement.module.css";

interface Props {
  readonly view: MaterialListView;
  readonly onChange: (view: MaterialListView) => void;
  readonly visibleCount: number;
}

const sorts = [
  { value: "nameAsc", label: "名称昇順" }, { value: "nameDesc", label: "名称降順" },
  { value: "quantityAsc", label: "必要数量昇順" }, { value: "quantityDesc", label: "必要数量降順" },
];

export function MaterialListControls({ view, onChange, visibleCount }: Props) {
  const dirty = view.query !== "" || view.progress !== "all" || view.categories.length > 0 || view.sort !== "nameAsc";
  return <Stack>
    <div className={styles.searchControls}>
      <TextInput aria-label="素材名検索" placeholder="アイテム名で検索" leftSection={<IconSearch size={14} aria-hidden />}
        value={view.query} onChange={event => onChange({ ...view, query: event.currentTarget.value })} />
      <SegmentedControl aria-label="調達状態" value={view.progress}
        onChange={value => onChange({ ...view, progress: value as ProgressFilter })}
        data={[{ value: "all", label: "すべて" }, { value: "pending", label: "未調達" }, { value: "done", label: "調達済み" }]} />
    </div>
    <Group justify="space-between" align="center">
      <Group role="group" aria-label="カテゴリ" gap="xs">
        <Chip.Group multiple value={[...view.categories]} onChange={values => onChange({ ...view, categories: values as ItemCategory[] })}>
          {(Object.keys(categoryLabels) as ItemCategory[]).map(category => <Chip key={category} value={category} size="xs">{categoryLabels[category]}</Chip>)}
        </Chip.Group>
      </Group>
      <Select size="xs" aria-label="並び替え" data={sorts} value={view.sort} allowDeselect={false}
        onChange={value => { if (value) onChange({ ...view, sort: value as MaterialSort }); }} />
    </Group>
    <Group justify="space-between">
      <Text size="xs" c="dimmed">{visibleCount} 品目を表示</Text>
      <Button variant="subtle" disabled={!dirty} onClick={() => onChange(initialMaterialListView)}>表示条件を解除</Button>
    </Group>
  </Stack>;
}
