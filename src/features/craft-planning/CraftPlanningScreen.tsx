"use client"

import { memo, useCallback, useMemo, useState } from "react"
import { IconArrowLeft } from "@tabler/icons-react"
import { usePlanningScroll } from "./usePlanningScroll"
import { Button, Stack } from "@mantine/core"
import { calculatePlan } from "@/domain/bom/calculate"
import type { PlannedProduct, PlanningState } from "@/domain/planning/model"
import type { PlanningWorkspace } from "@/features/workspace/usePlanningWorkspace"
import { CraftDetailPanel } from "./CraftDetailPanel/CraftDetailPanel"
import { CraftSearchPanel } from "./CraftSearchPanel/CraftSearchPanel"
import { CraftListPanel } from "./CraftListPanel/CraftListPanel"
import {
  searchCrafts,
  type CraftCandidate,
  type CraftSearch,
} from "@/infrastructure/api/searchCrafts"
import styles from "./craftPlanning.module.css"

const calculationFailure =
  "必要素材の計算に失敗しました。変更は反映されていません。"

type PlanningScreenWorkspace = Pick<
  PlanningWorkspace,
  | "recipes"
  | "plans"
  | "dispatch"
  | "searchRecipe"
  | "previewPlan"
  | "detailRequest"
> & {
  readonly state: Pick<PlanningState, "registered" | "editor">
}

export const CraftPlanningScreen = memo(function CraftPlanningScreen({
  workspace,
  visible = true,
  search = searchCrafts,
}: {
  readonly workspace: PlanningScreenWorkspace
  readonly visible?: boolean
  readonly search?: CraftSearch
}) {
  const {
    state,
    recipes,
    plans,
    dispatch,
    searchRecipe,
    previewPlan,
    detailRequest,
  } = workspace
  const [localError, setLocalError] = useState<string | null>(null)
  const editor = state.editor
  const scroll = usePlanningScroll({
    state,
    visible,
    requestId: detailRequest?.candidate.recipeId,
  })
  const {
    showDetail,
    openDetail,
    returnToList,
    listPane,
    detailPane,
    listViewport,
    bomViewport,
  } = scroll
  const current: PlannedProduct | undefined =
    editor.mode === "preview"
      ? editor.product
      : editor.mode === "registered"
        ? state.registered.find(
            (product) => product.recipeId === editor.recipeId,
          )
        : undefined
  const recipe = current ? recipes[current.recipeId] : undefined
  const registeredPlan =
    editor.mode === "registered" && plans.length === state.registered.length
      ? plans.find((plan) => plan.recipeId === editor.recipeId)
      : undefined
  const detailPlan = useMemo(() => {
    if (!recipe || !current) return null
    if (editor.mode === "preview") return previewPlan
    if (registeredPlan) return registeredPlan
    // An unrelated invalid registered plan must not hide a valid detail.
    try {
      return calculatePlan({
        recipe,
        requiredQuantity: current.quantity,
        selectedRecipeIds: current.selectedRecipeIds,
      })
    } catch {
      return null
    }
  }, [recipe, current, editor.mode, previewPlan, registeredPlan])
  const registeredRecipeIds = useMemo(
    () => state.registered.map((product) => product.recipeId),
    [state.registered],
  )

  const changeRecipe = useCallback(
    (itemId: string, selectedRecipeId: string) => {
      if (!recipe || !current) return
      try {
        calculatePlan({
          recipe,
          requiredQuantity: current.quantity,
          selectedRecipeIds: {
            ...current.selectedRecipeIds,
            [itemId]: selectedRecipeId,
          },
        })
      } catch {
        setLocalError(calculationFailure)
        return
      }
      setLocalError(null)
      if (editor.mode === "preview")
        dispatch({
          type: "selectPreviewRecipe",
          itemId,
          recipeId: selectedRecipeId,
        })
      if (editor.mode === "registered")
        dispatch({
          type: "selectRegisteredRecipe",
          recipeId: editor.recipeId,
          itemId,
          selectedRecipeId,
        })
    },
    [recipe, current, editor, dispatch],
  )

  const openRecipe = useCallback(
    (id: string, candidate: CraftCandidate) => {
      if (state.registered.some((product) => product.recipeId === id)) return
      setLocalError(null)
      openDetail()
      void searchRecipe(id, candidate)
    },
    [state.registered, openDetail, searchRecipe],
  )

  const selectRegistered = useCallback(
    (recipeId: string) => {
      setLocalError(null)
      dispatch({ type: "selectRegistered", recipeId })
      if (
        detailRequest ||
        editor.mode !== "registered" ||
        editor.recipeId !== recipeId ||
        !showDetail
      )
        openDetail()
    },
    [dispatch, detailRequest, editor, showDetail, openDetail],
  )
  const clearRegistered = useCallback(() => {
    dispatch({ type: "clearRegistered" })
    setLocalError(null)
  }, [dispatch])

  const changeQuantity = useCallback(
    (quantity: number) => {
      if (!recipe || !current || detailRequest) return false
      try {
        calculatePlan({
          recipe,
          requiredQuantity: quantity,
          selectedRecipeIds: current.selectedRecipeIds,
        })
      } catch {
        setLocalError(calculationFailure)
        return false
      }
      setLocalError(null)
      if (editor.mode === "preview")
        return dispatch({ type: "setPreviewQuantity", quantity })
      if (editor.mode === "registered")
        return dispatch({
          type: "setRegisteredQuantity",
          recipeId: editor.recipeId,
          quantity,
        })
      return false
    },
    [recipe, current, detailRequest, editor, dispatch],
  )
  const addPreview = useCallback(() => {
    if (!detailRequest) dispatch({ type: "addPreview" })
  }, [detailRequest, dispatch])
  const removeRegistered = useCallback(() => {
    if (editor.mode === "registered")
      dispatch({ type: "removeRegistered", recipeId: editor.recipeId })
  }, [editor, dispatch])

  return (
    <div className={styles.panes}>
      <section
        ref={listPane}
        className={`${styles.listPane} ${showDetail ? styles.compactHide : ""}`}
      >
        <Stack gap="md" className={styles.listStack}>
          <CraftSearchPanel
            search={search}
            onSelect={openRecipe}
            registeredRecipeIds={registeredRecipeIds}
          />
          <CraftListPanel
            viewportRef={listViewport}
            products={state.registered}
            recipes={recipes}
            selectedRecipeId={
              !detailRequest && editor.mode === "registered"
                ? editor.recipeId
                : undefined
            }
            onSelect={selectRegistered}
            onClear={clearRegistered}
          />
        </Stack>
      </section>
      <section
        ref={detailPane}
        className={`${styles.detailPane} ${!showDetail ? styles.compactHide : ""}`}
      >
        <Stack gap="md" className={styles.detailStack}>
          <Button
            variant="subtle"
            leftSection={<IconArrowLeft size={14} aria-hidden />}
            className={styles.compactBack}
            onClick={returnToList}
          >
            製作リストへ戻る
          </Button>
          <CraftDetailPanel
            bomViewportRef={bomViewport}
            mode={detailRequest ? "preview" : editor.mode}
            request={detailRequest}
            product={detailRequest ? undefined : current}
            recipe={detailRequest ? undefined : recipe}
            plan={detailRequest ? null : detailPlan}
            error={localError}
            onQuantityChange={changeQuantity}
            onRecipeChange={changeRecipe}
            onAdd={addPreview}
            onRemove={removeRegistered}
          />
        </Stack>
      </section>
    </div>
  )
})
