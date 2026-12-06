"use client";

import { ActionIcon, Box, Checkbox, Popover, Stack, Text, UnstyledButton } from "@mantine/core";
import { IconArrowDown, IconArrowUp, IconArrowsSort, IconFilter } from "@tabler/icons-react";
import type { ReactNode } from "react";
import type { RequiredMaterial } from "@/domain/bom/aggregate";
import { CopyIconButton } from "@/ui/CopyIconButton/CopyIconButton";
import { categoryLabels, categoryOptions, progressLabels, progressOptions, type MaterialListView, type MaterialSort, type MaterialSortField } from "../materialListView";
import styles from "../procurement.module.css";

interface Props {
  readonly rows: readonly RequiredMaterial[];
  readonly acquired: ReadonlySet<string>;
  readonly view: MaterialListView;
  readonly disabled: boolean;
  readonly emptyState: { readonly kind: "error" | "empty"; readonly message: string };
  readonly onViewChange: (view: MaterialListView) => void;
  readonly onToggle: (itemId: string) => void;
}

function ColumnFilter<T extends string>({ label, options, labels, selected, disabled, onChange }: {
  readonly label: string;
  readonly options: readonly T[];
  readonly labels: Record<T, string>;
  readonly selected: readonly T[];
  readonly disabled: boolean;
  readonly onChange: (values: readonly T[]) => void;
}) {
  const active = selected.length !== options.length;
  return (
    <Popover position="bottom-start" shadow="md" trapFocus returnFocus withinPortal>
      <Popover.Target>
        <ActionIcon type="button" size={24} variant={active ? "light" : "subtle"} color={active ? "blue" : "gray"} disabled={disabled} aria-label={label + "のフィルター"} aria-pressed={active}>
          <IconFilter size={14} aria-hidden="true" />
        </ActionIcon>
      </Popover.Target>
      <Popover.Dropdown>
        <Stack gap="xs" role="group" aria-label={label + "の絞り込み"}>
          <Text size="xs" fw={500}>{label}</Text>
          {options.map(option => (
            <Checkbox key={option} label={labels[option]} checked={selected.includes(option)} disabled={disabled}
              onChange={event => onChange(event.currentTarget.checked ? [...selected, option] : selected.filter(value => value !== option))} />
          ))}
        </Stack>
      </Popover.Dropdown>
    </Popover>
  );
}

function SortHeader({ label, field, sort, disabled, onSortChange, filter }: {
  readonly label: string;
  readonly field: MaterialSortField;
  readonly sort: MaterialSort;
  readonly disabled: boolean;
  readonly onSortChange: (sort: MaterialSort) => void;
  readonly filter?: ReactNode;
}) {
  const ascending = sort === `${field}Asc`;
  const descending = sort === `${field}Desc`;
  const Icon = ascending ? IconArrowUp : descending ? IconArrowDown : IconArrowsSort;
  const headerClass = field === "quantity" ? styles.quantityHeader : field === "progress" ? styles.checkHeader : field === "category" ? styles.categoryHeader : styles.nameHeader;
  return <Box role="columnheader" aria-sort={ascending ? "ascending" : descending ? "descending" : "none"} className={headerClass}>
    <UnstyledButton type="button" disabled={disabled} className={styles.sortHeader} onClick={() => onSortChange(ascending ? `${field}Desc` : `${field}Asc`)}>
      <Text component="span" size="xs">{label}</Text><Icon size={14} aria-hidden="true" />
    </UnstyledButton>
    {filter}
  </Box>;
}

export function MaterialList({ rows, acquired, view, disabled, emptyState, onViewChange, onToggle }: Props) {
  const sortProps = { sort: view.sort, disabled, onSortChange: (sort: MaterialSort) => onViewChange({ ...view, sort }) };
  return <div role="table" aria-label="必要素材一覧">
    <div role="row" className={styles.tableHeader}>
      <SortHeader label="調達済み" field="progress" {...sortProps} filter={
        <ColumnFilter label="調達状態" options={progressOptions} labels={progressLabels} selected={view.progress} disabled={disabled} onChange={progress => onViewChange({ ...view, progress })} />
      } />
      <SortHeader label="アイテム名" field="name" {...sortProps} />
      <SortHeader label="カテゴリ" field="category" {...sortProps} filter={
        <ColumnFilter label="カテゴリ" options={categoryOptions} labels={categoryLabels} selected={view.categories} disabled={disabled} onChange={categories => onViewChange({ ...view, categories })} />
      } />
      <SortHeader label="必要数量" field="quantity" {...sortProps} />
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
