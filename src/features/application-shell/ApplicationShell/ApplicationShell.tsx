"use client";

import { AppShell, Container } from "@mantine/core";
import type { ReactNode } from "react";
import styles from "./applicationShell.module.css";

export interface ApplicationShellProps {
  readonly children: ReactNode;
  readonly header: ReactNode;
  readonly fitViewport?: boolean;
  readonly fitCompactViewport?: boolean;
}

export function ApplicationShell({ children, header, fitViewport = false, fitCompactViewport = false }: ApplicationShellProps) {
  return (
    <AppShell header={{ height: 40 }}>
      {header}
      <AppShell.Main className={fitViewport ? `${styles.viewportMain} ${fitCompactViewport ? styles.compactMain : ""}` : undefined}>
        <Container size="xl" py="xl" className={fitViewport ? `${styles.viewportContent} ${fitCompactViewport ? styles.compactContent : ""}` : undefined}>{children}</Container>
      </AppShell.Main>
    </AppShell>
  );
}
