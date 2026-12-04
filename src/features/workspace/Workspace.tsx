"use client";

import { useState } from "react";
import { Alert, Button, Group, Loader, SegmentedControl, Stack, Text } from "@mantine/core";
import { CraftPlanningScreen } from "@/features/craft-planning/CraftPlanningScreen";
import { RequiredMaterialsScreen } from "@/features/required-materials/RequiredMaterialsScreen";
import { ApplicationHeader } from "@/features/application-shell/ApplicationHeader/ApplicationHeader";
import { ApplicationShell } from "@/features/application-shell/ApplicationShell/ApplicationShell";
import styles from "./workspace.module.css";
import { usePlanningWorkspace } from "./usePlanningWorkspace";

export function Workspace() {
  const workspace = usePlanningWorkspace();
  return <WorkspaceView workspace={workspace} />;
}

export function WorkspaceView({ workspace }: { readonly workspace: ReturnType<typeof usePlanningWorkspace> }) {
  const [screen, setScreen] = useState("planning");
  const { status, error } = workspace;
  return (
    <ApplicationShell header={<ApplicationHeader />} fitViewport={status === "ready" && screen === "planning"}>
      <Stack gap="xl" className={status === "ready" && screen === "planning" ? styles.planning : undefined}>
        {status === "restoring" && (
          <Group role="status"><Loader size="sm" /><Text>製作計画を復元しています…</Text></Group>
        )}
        {status === "blocked" && (
          <Alert color="red" title="製作計画の復元を停止しました">
            <Stack align="flex-start">
              <Text>{error}</Text>
              <Text>保存済みデータは削除・上書きしていません。</Text>
              <Button variant="light" color="red" onClick={workspace.retryRestore}>復元を再試行</Button>
            </Stack>
          </Alert>
        )}
        {status === "ready" && (
          <>
            <Group>
              <SegmentedControl
                value={screen}
                onChange={setScreen}
                data={[
                  { value: "planning", label: "計画" },
                  { value: "materials", label: "調達" },
                  { value: "crafting", label: "製作" },
                ]}
                aria-label="画面を選択"
              />
            </Group>
            {error && (
              <Alert color="red" title="処理を完了できませんでした" role="alert">{error}</Alert>
            )}
            <div hidden={screen !== "planning"} className={styles.planningContent}>
              <CraftPlanningScreen workspace={workspace} visible={screen === "planning"} />
            </div>
            <div style={{ display: screen === "materials" ? "block" : "none" }}>
              <RequiredMaterialsScreen workspace={workspace} onGoToPlanning={() => setScreen("planning")} />
            </div>
            <div hidden={screen !== "crafting"}>
              <Text c="dimmed">製作画面は設計中です。</Text>
            </div>
          </>
        )}
      </Stack>
    </ApplicationShell>
  );
}
