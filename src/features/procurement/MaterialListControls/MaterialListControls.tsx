"use client";

import { Chip, CloseButton, Group, SegmentedControl, Stack, TextInput } from "@mantine/core";
import { IconSearch } from "@tabler/icons-react";
import type { ItemCategory } from "@/domain/bom/model";
import { categoryLabels, type MaterialListView, type ProgressFilter } from "../materialListView";
import styles from "../procurement.module.css";

interface Props {
  readonly view: MaterialListView;
  readonly disabled: boolean;
  readonly onChange: (view: MaterialListView) => void;
}

export function MaterialListControls({ view, disabled, onChange }: Props) {
  return <Stack>
    <div className={styles.searchControls}>
      <TextInput disabled={disabled} aria-label="素材名検索" placeholder="アイテム名で検索" leftSection={<IconSearch size={14} aria-hidden />}
        rightSection={view.query ? <CloseButton disabled={disabled} size="xs" aria-label="検索をクリア" onClick={() => onChange({ ...view, query: "" })} /> : null}
        value={view.query} onChange={event => onChange({ ...view, query: event.currentTarget.value })} />
      <SegmentedControl disabled={disabled} aria-label="調達状態" value={view.progress}
        onChange={value => onChange({ ...view, progress: value as ProgressFilter })}
        data={[{ value: "all", label: "すべて" }, { value: "pending", label: "未調達" }, { value: "done", label: "調達済み" }]} />
    </div>
    <Group role="group" aria-label="カテゴリ" gap="xs">
        <Chip.Group multiple value={[...view.categories]} onChange={values => onChange({ ...view, categories: values as ItemCategory[] })}>
          {(Object.keys(categoryLabels) as ItemCategory[]).map(category => <Chip disabled={disabled} key={category} value={category} size="xs">{categoryLabels[category]}</Chip>)}
        </Chip.Group>
    </Group>
  </Stack>;
}
