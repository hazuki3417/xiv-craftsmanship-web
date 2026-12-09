"use client"

import { useState, type Ref } from "react"
import {
  ActionIcon,
  Checkbox,
  CloseButton,
  Group,
  MultiSelect,
  Paper,
  Progress,
  ScrollArea,
  Stack,
  Text,
  TextInput,
  Title,
  UnstyledButton,
} from "@mantine/core"
import {
  IconArrowDown,
  IconArrowUp,
  IconArrowsSort,
  IconCircleCheck,
  IconInfoCircle,
  IconRotate,
  IconSearch,
} from "@tabler/icons-react"
import { CopyIconButton } from "@/ui/CopyIconButton/CopyIconButton"
import {
  type CraftingRow,
  type CraftingSortField,
  initialCraftingListView,
  nextCraftingSort,
  progressLabels,
  progressOptions,
  roleLabels,
  roleOptions,
  selectCraftingRows,
} from "./craftingListView"
import scrollStyles from "@/ui/scrollArea.module.css"
import styles from "./crafting.module.css"

export interface CraftingScreenProps {
  readonly rows: readonly CraftingRow[]
  readonly completedRecipeIds: readonly string[]
  readonly hasRegisteredProducts: boolean
  readonly resetNotice?: boolean
  readonly error?: string
  readonly viewportRef?: Ref<HTMLDivElement>
  readonly onToggle: (recipeId: string) => void
}
const columns: readonly { field: CraftingSortField; label: string }[] = [
  { field: "stage", label: "工程" },
  { field: "name", label: "アイテム名" },
  { field: "job", label: "ジョブ" },
  { field: "level", label: "Lv." },
  { field: "rounds", label: "製作回数" },
  { field: "output", label: "完成数量" },
]

export function CraftingScreen({
  rows,
  completedRecipeIds,
  hasRegisteredProducts,
  resetNotice,
  error,
  viewportRef,
  onToggle,
}: CraftingScreenProps) {
  const [view, setView] = useState(initialCraftingListView)
  const completed = new Set(completedRecipeIds)
  const total = hasRegisteredProducts ? rows.length : 0
  const count = hasRegisteredProducts
    ? rows.filter((row) => completed.has(row.recipeId)).length
    : 0
  const disabled = !!error || total === 0
  const isInitialSort =
    view.sorts.length === 1 &&
    view.sorts[0].field === "stage" &&
    view.sorts[0].direction === "asc"
  const visible = disabled ? [] : selectCraftingRows(rows, completed, view)
  const jobs = [...new Set(rows.map((row) => row.job))].sort((a, b) =>
    a.localeCompare(b, "ja"),
  )
  const message =
    error ??
    (!hasRegisteredProducts
      ? "製作品が登録されていません"
      : total === 0
        ? "製作対象はありません"
        : "条件に一致する製作対象がありません")
  return (
    <Paper className={styles.panel}>
      <Stack className={styles.content}>
        <fieldset className={styles.progressHeader} aria-label="製作状況">
          <Title order={2} size="h4" className={styles.progressTitle}>
            製作対象
          </Title>
          {!disabled && count === total ? (
            <Group
              gap="xs"
              wrap="nowrap"
              className={styles.notice}
              c="green"
              role="status"
            >
              <IconCircleCheck size={16} aria-hidden />
              <Text size="xs" c="green">
                製作完了
              </Text>
            </Group>
          ) : !disabled && resetNotice ? (
            <Group
              gap="xs"
              wrap="nowrap"
              className={styles.notice}
              c="dimmed"
              role="status"
            >
              <IconInfoCircle size={16} aria-hidden />
              <Text size="xs" c="dimmed">
                製作済みチェックをリセットしました
              </Text>
            </Group>
          ) : null}
          <Text size="xs" role="status" className={styles.count}>
            製作済み {error ? "-" : count} / {error ? "-" : total} 品目
          </Text>
        </fieldset>
        {error ? (
          <Progress.Root
            size="sm"
            role="progressbar"
            aria-label="製作進捗"
            aria-valuetext="算出できません"
          />
        ) : (
          <Progress
            size="sm"
            value={total ? (count / total) * 100 : 0}
            aria-label="製作進捗"
          />
        )}
        <Stack gap="xs">
          <TextInput
            aria-label="製作対象検索"
            placeholder="アイテム名で検索"
            value={view.query}
            disabled={disabled}
            leftSection={<IconSearch size={14} aria-hidden />}
            rightSection={
              view.query ? (
                <CloseButton
                  aria-label="検索をクリア"
                  size="xs"
                  disabled={disabled}
                  onClick={() =>
                    setView((previous) => ({ ...previous, query: "" }))
                  }
                />
              ) : null
            }
            onChange={(event) =>
              setView({ ...view, query: event.currentTarget.value })
            }
          />
          <div className={styles.filters}>
            <Group
              role="group"
              aria-label="製作状態の絞り込み"
              gap="sm"
              className={styles.filterGroup}
            >
              {progressOptions.map((option) => (
                <Checkbox
                  key={option}
                  label={progressLabels[option]}
                  disabled={disabled}
                  checked={view.progress.includes(option)}
                  styles={{
                    label: { paddingInlineStart: "var(--mantine-spacing-xs)" },
                  }}
                  onChange={(event) =>
                    setView({
                      ...view,
                      progress: event.currentTarget.checked
                        ? [...view.progress, option]
                        : view.progress.filter((value) => value !== option),
                    })
                  }
                />
              ))}
            </Group>
            <Group
              role="group"
              aria-label="区分の絞り込み"
              gap="sm"
              className={styles.filterGroup}
            >
              {roleOptions.map((option) => (
                <Checkbox
                  key={option}
                  label={roleLabels[option]}
                  disabled={disabled}
                  checked={view.roles.includes(option)}
                  styles={{
                    label: { paddingInlineStart: "var(--mantine-spacing-xs)" },
                  }}
                  onChange={(event) =>
                    setView({
                      ...view,
                      roles: event.currentTarget.checked
                        ? [...view.roles, option]
                        : view.roles.filter((value) => value !== option),
                    })
                  }
                />
              ))}
            </Group>
          </div>
          <MultiSelect
            aria-label="ジョブの絞り込み"
            placeholder="すべての製作ジョブ"
            data={jobs}
            value={[...view.jobs]}
            onChange={(values) =>
              setView((previous) => ({ ...previous, jobs: values }))
            }
            disabled={disabled}
            clearable
          />
        </Stack>
        {/* biome-ignore lint/a11y/useSemanticElements: Responsive grid table needs an independently scrolling body. */}
        <div
          role="table"
          aria-label="製作対象一覧"
          className={`${styles.list} ${scrollStyles.area}`}
        >
          {/* biome-ignore lint/a11y/useSemanticElements: Responsive grid table row. */}
          <div role="row" tabIndex={-1} className={styles.header}>
            {/* biome-ignore lint/a11y/useSemanticElements: Responsive grid column header contains the sort reset action. */}
            <div
              role="columnheader"
              tabIndex={-1}
              aria-label="製作済み"
              className={styles.check}
            >
              <ActionIcon
                variant="subtle"
                color="gray"
                size={24}
                type="button"
                aria-label="ソート順をリセット"
                disabled={disabled || isInitialSort}
                onClick={() =>
                  setView((previous) => ({
                    ...previous,
                    sorts: initialCraftingListView.sorts,
                  }))
                }
              >
                <IconRotate size={16} aria-hidden />
              </ActionIcon>
            </div>
            {columns.map((column) => {
              const index = view.sorts.findIndex(
                (sort) => sort.field === column.field,
              )
              const direction = view.sorts[index]?.direction
              const Icon =
                direction === "asc"
                  ? IconArrowUp
                  : direction === "desc"
                    ? IconArrowDown
                    : IconArrowsSort
              return (
                // biome-ignore lint/a11y/useSemanticElements: CSS grid column header matches compact body layout.
                <div
                  key={column.field}
                  role="columnheader"
                  tabIndex={-1}
                  className={styles[column.field]}
                  aria-sort={
                    index === 0
                      ? direction === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                >
                  <UnstyledButton
                    className={styles.sortHeader}
                    disabled={disabled}
                    aria-label={column.label}
                    aria-description={
                      index >= 0
                        ? `優先順位 ${index + 1}、${direction === "asc" ? "昇順" : "降順"}`
                        : "指定なし"
                    }
                    onClick={() =>
                      setView((previous) => ({
                        ...previous,
                        sorts: nextCraftingSort(previous.sorts, column.field),
                      }))
                    }
                  >
                    <Text component="span" size="xs">
                      {column.label}
                    </Text>
                    <Icon size={14} aria-hidden />
                    <Text
                      component="span"
                      size="xs"
                      c="dimmed"
                      aria-hidden
                      style={{
                        visibility: index >= 0 ? "visible" : "hidden",
                        flexShrink: 0,
                      }}
                    >
                      {index >= 0 ? index + 1 : 0}
                    </Text>
                  </UnstyledButton>
                </div>
              )
            })}
          </div>
          <ScrollArea
            type="auto"
            scrollbars="y"
            scrollbarSize="var(--app-scrollbar-size)"
            classNames={{
              root: scrollStyles.area,
              viewport: scrollStyles.viewport,
            }}
            className={styles.body}
            viewportRef={viewportRef}
            viewportProps={{
              role: "region",
              "aria-label": "製作対象のスクロール領域",
              tabIndex: 0,
            }}
          >
            {/* biome-ignore lint/a11y/useSemanticElements: Grid rowgroup inside the scroll viewport. */}
            <div role="rowgroup">
              {visible.length === 0 ? (
                // biome-ignore lint/a11y/useSemanticElements: Responsive empty grid row.
                <div role="row" tabIndex={-1}>
                  {/* biome-ignore lint/a11y/useSemanticElements: Grid cell spans all columns. */}
                  <div role="cell" aria-colspan={7} className={styles.empty}>
                    <Text
                      size="sm"
                      c={error ? "red" : "dimmed"}
                      role={error ? "alert" : "status"}
                    >
                      {message}
                    </Text>
                  </div>
                </div>
              ) : (
                visible.map((row) => {
                  const done = completed.has(row.recipeId)
                  const label = `${row.itemName}（${row.job}・Lv. ${row.craftLevel ?? "-"}）`
                  return (
                    // biome-ignore lint/a11y/useSemanticElements: Responsive grid row with compact multi-line layout.
                    <div
                      role="row"
                      tabIndex={-1}
                      className={styles.row}
                      key={row.recipeId}
                    >
                      {/* biome-ignore lint/a11y/useSemanticElements: Grid table cell. */}
                      <div role="cell" className={styles.check}>
                        <Checkbox
                          aria-label={`${label}を製作済みにする`}
                          checked={done}
                          onChange={() => onToggle(row.recipeId)}
                        />
                      </div>
                      <Text
                        role="cell"
                        className={styles.stage}
                        size="sm"
                        c="dimmed"
                      >
                        {row.stage}
                      </Text>
                      {/* biome-ignore lint/a11y/useSemanticElements: Grid table cell with copy action. */}
                      <div role="cell" className={styles.name}>
                        <div className={styles.value}>
                          <Text c={done ? "dimmed" : undefined}>
                            {row.itemName}
                          </Text>
                          <Text size="xs" c="dimmed">
                            {row.roles
                              .map((role) => roleLabels[role])
                              .join(" / ")}
                          </Text>
                        </div>
                        <CopyIconButton
                          value={row.itemName}
                          label={`${label}のアイテム名をコピー`}
                        />
                      </div>
                      <Text
                        role="cell"
                        className={styles.job}
                        size="xs"
                        c="dimmed"
                      >
                        {row.job}
                      </Text>
                      <Text
                        role="cell"
                        className={styles.level}
                        size="xs"
                        c="dimmed"
                      >
                        {row.craftLevel ?? "-"}
                      </Text>
                      {/* biome-ignore lint/a11y/useSemanticElements: Grid table cell with copy action. */}
                      <div role="cell" className={styles.rounds}>
                        <Text
                          className={styles.value}
                          ta="right"
                          c={done ? "dimmed" : undefined}
                        >
                          {row.rounds.toLocaleString("ja-JP")}
                        </Text>
                        <CopyIconButton
                          value={String(row.rounds)}
                          label={`${label}の製作回数をコピー`}
                        />
                      </div>
                      {/* biome-ignore lint/a11y/useSemanticElements: Grid table cell with copy action. */}
                      <div role="cell" className={styles.output}>
                        <Text
                          className={styles.value}
                          ta="right"
                          c={done ? "dimmed" : undefined}
                        >
                          {row.output.toLocaleString("ja-JP")}
                        </Text>
                        <CopyIconButton
                          value={String(row.output)}
                          label={`${label}の完成数量をコピー`}
                        />
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </ScrollArea>
        </div>
      </Stack>
    </Paper>
  )
}
