"use client"

import { ActionIcon, CopyButton } from "@mantine/core"
import { IconCheck, IconCopy } from "@tabler/icons-react"

interface CopyIconButtonProps {
  readonly value: string
  readonly label: string
  readonly disabled?: boolean
}

/** Copies a value without changing the surrounding layout. */
export function CopyIconButton({
  value,
  label,
  disabled,
}: CopyIconButtonProps) {
  return (
    <CopyButton value={value} timeout={2000}>
      {({ copied, copy }) => (
        <ActionIcon
          type="button"
          variant="subtle"
          color={copied ? "green" : "gray"}
          size={24}
          style={{ flexShrink: 0 }}
          disabled={disabled}
          aria-label={copied ? `${label}（コピー済み）` : label}
          onClick={copy}
        >
          {copied ? (
            <IconCheck size={14} aria-hidden="true" />
          ) : (
            <IconCopy size={14} aria-hidden="true" />
          )}
        </ActionIcon>
      )}
    </CopyButton>
  )
}
