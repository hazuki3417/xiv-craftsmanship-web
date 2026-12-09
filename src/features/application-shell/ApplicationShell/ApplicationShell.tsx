"use client"

import { AppShell, Container } from "@mantine/core"
import type { ReactNode } from "react"
import styles from "./applicationShell.module.css"

export interface ApplicationShellProps {
  readonly children: ReactNode
  readonly header: ReactNode
  readonly fitViewport?: boolean
}

export function ApplicationShell({
  children,
  header,
  fitViewport = false,
}: ApplicationShellProps) {
  return (
    <AppShell header={{ height: 40 }}>
      {header}
      <AppShell.Main className={fitViewport ? styles.viewportMain : undefined}>
        <Container
          size="xl"
          py="md"
          className={fitViewport ? styles.viewportContent : undefined}
        >
          {children}
        </Container>
      </AppShell.Main>
    </AppShell>
  )
}
