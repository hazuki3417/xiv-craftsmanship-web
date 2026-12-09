"use client"

import { useEffect, useId, useState, type ReactNode } from "react"
import { Group, NumberInput, Stack, Text } from "@mantine/core"
import { validFinishedQuantity } from "@/domain/planning/model"

export interface QuantityEditorProps {
  readonly quantity: number
  readonly action?: ReactNode
  readonly onCommit: (quantity: number) => boolean
}

/** Commit valid values immediately; invalid drafts never affect calculations or persistence. */
export function QuantityEditor({
  quantity,
  onCommit,
  action,
}: QuantityEditorProps) {
  const id = useId()
  const [draft, setDraft] = useState<string | number>(quantity)
  useEffect(() => setDraft(quantity), [quantity])
  const valid = typeof draft === "number" && validFinishedQuantity(draft)

  return (
    <Stack gap={0}>
      <Group justify="space-between" align="center" gap={4} wrap="nowrap">
        <Text
          component="label"
          htmlFor={id}
          style={{ whiteSpace: "nowrap", flexShrink: 0 }}
        >
          希望数量
        </Text>
        {action && (
          <Group gap={4} wrap="nowrap" ml="auto">
            {action}
          </Group>
        )}
        <NumberInput
          id={id}
          w="6rem"
          style={{ flexShrink: 0 }}
          value={draft}
          onChange={(value) => {
            setDraft(value)
            if (
              typeof value === "number" &&
              validFinishedQuantity(value) &&
              onCommit(value) === false
            )
              setDraft(quantity)
          }}
          min={1}
          max={999}
          step={1}
          clampBehavior="none"
          allowDecimal={false}
          allowNegative={false}
          error={!valid}
          aria-describedby={!valid ? `${id}-error` : undefined}
          onBlur={() => setDraft(quantity)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === "Escape") {
              event.currentTarget.blur()
            }
          }}
        />
      </Group>
      {!valid && (
        <Text id={`${id}-error`} c="red" size="xs">
          1〜999の整数を入力してください
        </Text>
      )}
    </Stack>
  )
}
