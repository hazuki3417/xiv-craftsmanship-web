"use client"

import { AppShell, Container } from "@mantine/core"
import type { ReactNode } from "react"
import { ApplicationFooter } from "../ApplicationFooter/ApplicationFooter"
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
    <AppShell
      header={{ height: 40 }}
      className={
        fitViewport ? `${styles.shell} ${styles.viewportShell}` : styles.shell
      }
    >
      {header}
      <AppShell.Main className={styles.main}>
        <Container
          size="xl"
          py="md"
          className={fitViewport ? styles.viewportContent : undefined}
        >
          {children}
        </Container>
      </AppShell.Main>
      <ApplicationFooter />
    </AppShell>
  )
}
