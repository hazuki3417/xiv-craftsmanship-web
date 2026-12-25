"use client"

import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react"
import { Alert, Button, Stack, Text } from "@mantine/core"
import { CraftingScreen } from "@/features/crafting/CraftingScreen"
import { projectCrafting } from "./craftingProjection"
import { ProcurementScreen } from "@/features/procurement/ProcurementScreen"
import { projectProcurement } from "./procurementProjection"
import { CraftPlanningScreen } from "@/features/craft-planning/CraftPlanningScreen"
import { ApplicationHeader } from "@/features/application-shell/ApplicationHeader/ApplicationHeader"
import { ApplicationShell } from "@/features/application-shell/ApplicationShell/ApplicationShell"
import type { CraftSearch } from "@/infrastructure/api/searchCrafts"
import styles from "./workspace.module.css"
import { WorkflowStepper, type WorkspaceScreen } from "./WorkflowStepper"
import { usePlanningWorkspace } from "./usePlanningWorkspace"
import { StartupSequence, StartupSplash } from "./startup/StartupSequence"

export function Workspace() {
  const workspace = usePlanningWorkspace()
  return (
    <StartupSequence status={workspace.status}>
      <WorkspaceView workspace={workspace} />
    </StartupSequence>
  )
}

export function WorkspaceView({
  workspace,
  search,
  initialScreen = "planning",
}: {
  readonly workspace: ReturnType<typeof usePlanningWorkspace>
  readonly search?: CraftSearch
  readonly initialScreen?: "planning" | "materials" | "crafting"
}) {
  const [screen, setScreen] = useState<WorkspaceScreen>(initialScreen)
  const { status, error } = workspace
  const procurementViewport = useRef<HTMLDivElement>(null)
  const procurementScroll = useRef({ list: 0, document: 0 })
  const craftingViewport = useRef<HTMLDivElement>(null)
  const craftingScroll = useRef({ list: 0, document: 0 })
  const boundedQuery = "(min-height: 30em)"
  const fitViewport = status === "ready"
  const { plans, recipes, dispatch, searchRecipe, previewPlan, detailRequest } =
    workspace
  const { registered, editor } = workspace.state
  const registeredCount = registered.length
  const procurement = useMemo(
    () => projectProcurement(plans, registeredCount),
    [plans, registeredCount],
  )
  const crafting = useMemo(
    () => projectCrafting(plans, registeredCount, recipes),
    [plans, registeredCount, recipes],
  )
  const planning = useMemo(
    () => ({
      state: { registered, editor },
      recipes,
      plans,
      dispatch,
      searchRecipe,
      previewPlan,
      detailRequest,
    }),
    [
      registered,
      editor,
      recipes,
      plans,
      dispatch,
      searchRecipe,
      previewPlan,
      detailRequest,
    ],
  )
  const availableItemIds = useMemo(
    () => procurement.materials.map((row) => row.itemId),
    [procurement.materials],
  )
  const availableRecipeIds = useMemo(
    () => crafting.rows.map((row) => row.recipeId),
    [crafting.rows],
  )
  const toggleAcquired = useCallback(
    (itemId: string) => {
      if (!procurement.error)
        dispatch({ type: "toggleAcquired", itemId, availableItemIds })
    },
    [dispatch, procurement.error, availableItemIds],
  )
  const toggleCompleted = useCallback(
    (recipeId: string) => {
      if (!crafting.error)
        dispatch({ type: "toggleCompleted", recipeId, availableRecipeIds })
    },
    [dispatch, crafting.error, availableRecipeIds],
  )
  const changeScreen = (next: WorkspaceScreen) => {
    if (screen === "crafting" && next !== screen) {
      if (window.matchMedia(boundedQuery).matches) {
        craftingScroll.current.list = craftingViewport.current?.scrollTop ?? 0
      } else {
        craftingScroll.current.document = window.scrollY
      }
    }
    if (screen === "materials" && next !== screen) {
      if (window.matchMedia(boundedQuery).matches) {
        procurementScroll.current.list =
          procurementViewport.current?.scrollTop ?? 0
      } else {
        procurementScroll.current.document = window.scrollY
      }
    }
    setScreen(next)
  }
  useLayoutEffect(() => {
    if (status !== "ready") return
    if (screen === "crafting") {
      if (window.matchMedia(boundedQuery).matches) {
        craftingViewport.current?.scrollTo({ top: craftingScroll.current.list })
      } else {
        window.scrollTo({ top: craftingScroll.current.document })
      }
      return
    }
    if (screen !== "materials") return
    if (window.matchMedia(boundedQuery).matches) {
      procurementViewport.current?.scrollTo({
        top: procurementScroll.current.list,
      })
    } else {
      window.scrollTo({ top: procurementScroll.current.document })
    }
  }, [screen, status])
  const showError =
    error && (screen === "planning" || error !== workspace.calculationError)
  if (status === "restoring") return <StartupSplash animated={false} />

  return (
    <ApplicationShell header={<ApplicationHeader />} fitViewport={fitViewport}>
      <Stack gap="sm" className={fitViewport ? styles.workspace : undefined}>
        {status === "blocked" && (
          <Alert color="red" title="製作計画の復元を停止しました">
            <Stack align="flex-start">
              <Text>{error}</Text>
              <Text>保存済みデータは削除・上書きしていません。</Text>
              <Button
                variant="light"
                color="red"
                onClick={workspace.retryRestore}
              >
                復元を再試行
              </Button>
            </Stack>
          </Alert>
        )}
        {status === "ready" && (
          <>
            <WorkflowStepper screen={screen} onChange={changeScreen} />
            {showError && (
              <Alert
                color="red"
                title="処理を完了できませんでした"
                role="alert"
              >
                {error}
              </Alert>
            )}
            <section
              aria-label="計画画面"
              hidden={screen !== "planning"}
              className={styles.screenContent}
            >
              <CraftPlanningScreen
                workspace={planning}
                visible={screen === "planning"}
                search={search}
              />
            </section>
            <section
              aria-label="調達画面"
              hidden={screen !== "materials"}
              className={styles.screenContent}
            >
              <ProcurementScreen
                materials={procurement.materials}
                acquiredItemIds={workspace.state.acquiredItemIds}
                hasRegisteredProducts={workspace.state.registered.length > 0}
                resetNotice={workspace.procurementResetNotice}
                error={procurement.error}
                viewportRef={procurementViewport}
                onToggle={toggleAcquired}
              />
            </section>
            <section
              aria-label="製作画面"
              hidden={screen !== "crafting"}
              className={styles.screenContent}
            >
              <CraftingScreen
                rows={crafting.rows}
                completedRecipeIds={workspace.state.completedRecipeIds}
                hasRegisteredProducts={workspace.state.registered.length > 0}
                resetNotice={workspace.craftingResetNotice}
                error={crafting.error}
                viewportRef={craftingViewport}
                onToggle={toggleCompleted}
              />
            </section>
          </>
        )}
      </Stack>
    </ApplicationShell>
  )
}
