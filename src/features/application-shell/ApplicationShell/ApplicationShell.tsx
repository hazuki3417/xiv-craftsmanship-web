"use client";

import { AppShell, Container } from "@mantine/core";
import type { ReactNode } from "react";

export interface ApplicationShellProps {
  readonly children: ReactNode;
  readonly header: ReactNode;
}

export function ApplicationShell({ children, header }: ApplicationShellProps) {
  return (
    <AppShell header={{ height: 40 }}>
      {header}
      <AppShell.Main>
        <Container size="xl" py="xl">{children}</Container>
      </AppShell.Main>
    </AppShell>
  );
}
