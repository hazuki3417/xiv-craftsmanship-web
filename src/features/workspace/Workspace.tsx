"use client";

import { useState } from "react";
import { Alert, Button, Group, Loader, SegmentedControl, Stack, Text } from "@mantine/core";
import { CraftPlanningScreen } from "@/features/craft-planning/CraftPlanningScreen";
import { RequiredMaterialsScreen } from "@/features/required-materials/RequiredMaterialsScreen";
import { DEMO_RECIPE_ID } from "@/infrastructure/api/recipeGateway";
import { ApplicationHeader } from "@/features/application-shell/ApplicationHeader/ApplicationHeader";
import { ApplicationShell } from "@/features/application-shell/ApplicationShell/ApplicationShell";
import { usePlanningWorkspace } from "./usePlanningWorkspace";

export function Workspace() {
  const workspace = usePlanningWorkspace();
  return <WorkspaceView workspace={workspace} />;
}

export function WorkspaceView({ workspace }: { readonly workspace: ReturnType<typeof usePlanningWorkspace> }) {
  const [screen, setScreen] = useState("planning");
  const { status, state, error } = workspace;
  const demoActive = state.registered.some((product) => product.recipeId === DEMO_RECIPE_ID)
    || (state.editor.mode === "preview" && state.editor.product.recipeId === DEMO_RECIPE_ID);
  return (
    <ApplicationShell header={<ApplicationHeader />}>
      <Stack gap="xl">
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
                  { value: "planning", label: "製作計画" },
                  { value: "materials", label: "必要素材" },
                ]}
                aria-label="画面を選択"
              />
            </Group>
            {demoActive && (
              <Alert color="yellow" title="サンプルデータを使用中">
                この計画には操作確認用のサンプルが含まれています。実際のFFXIVのレシピ・素材データではありません。
              </Alert>
            )}
            {error && (
              <Alert color="red" title="処理を完了できませんでした" role="alert">{error}</Alert>
            )}
            <div style={{ display: screen === "planning" ? "block" : "none" }}>
              <CraftPlanningScreen workspace={workspace} />
            </div>
            <div style={{ display: screen === "materials" ? "block" : "none" }}>
              <RequiredMaterialsScreen workspace={workspace} onGoToPlanning={() => setScreen("planning")} />
            </div>
          </>
        )}
      </Stack>
    </ApplicationShell>
  );
}
