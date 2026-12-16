"use client"

import { memo } from "react"
import { Checkbox, CloseButton, Group, Stack, TextInput } from "@mantine/core"
import { IconSearch } from "@tabler/icons-react"
import {
  categoryLabels,
  categoryOptions,
  progressLabels,
  progressOptions,
  type MaterialListView,
} from "../materialListView"
import styles from "../procurement.module.css"

interface Props {
  readonly view: MaterialListView
  readonly disabled: boolean
  readonly onChange: (view: MaterialListView) => void
}

export const MaterialListControls = memo(function MaterialListControls({
  view,
  disabled,
  onChange,
}: Props) {
  return (
    <Stack gap="xs">
      <TextInput
        disabled={disabled}
        aria-label="素材名検索"
        placeholder="アイテム名で検索"
        leftSection={<IconSearch size={14} aria-hidden />}
        rightSection={
          view.query ? (
            <CloseButton
              disabled={disabled}
              size="xs"
              aria-label="検索をクリア"
              onClick={() => onChange({ ...view, query: "" })}
            />
          ) : null
        }
        value={view.query}
        onChange={(event) =>
          onChange({ ...view, query: event.currentTarget.value })
        }
      />
      <div className={styles.filterControls}>
        <Group
          role="group"
          aria-label="調達状態の絞り込み"
          gap="sm"
          className={styles.filterGroup}
        >
          {progressOptions.map((option) => (
            <Checkbox
              styles={{
                label: { paddingInlineStart: "var(--mantine-spacing-xs)" },
              }}
              key={option}
              label={progressLabels[option]}
              checked={view.progress.includes(option)}
              disabled={disabled}
              onChange={(event) =>
                onChange({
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
          aria-label="カテゴリの絞り込み"
          gap="sm"
          className={styles.filterGroup}
        >
          {categoryOptions.map((option) => (
            <Checkbox
              styles={{
                label: { paddingInlineStart: "var(--mantine-spacing-xs)" },
              }}
              key={option}
              label={categoryLabels[option]}
              checked={view.categories.includes(option)}
              disabled={disabled}
              onChange={(event) =>
                onChange({
                  ...view,
                  categories: event.currentTarget.checked
                    ? [...view.categories, option]
                    : view.categories.filter((value) => value !== option),
                })
              }
            />
          ))}
        </Group>
      </div>
    </Stack>
  )
})
