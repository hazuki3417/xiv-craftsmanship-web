"use client"

import { useState } from "react"
import { IconArrowLeft } from "@tabler/icons-react"
import { usePlanningScroll } from "./usePlanningScroll"
import { Button, Stack } from "@mantine/core"
import { calculatePlan } from "@/domain/bom/calculate"
import type { PlannedProduct } from "@/domain/planning/model"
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

export function CraftPlanningScreen({
  workspace,
  visible = true,
  search = searchCrafts,
}: {
  readonly workspace: PlanningWorkspace
  readonly visible?: boolean
  readonly search?: CraftSearch
}) {
  const { state, recipes, dispatch, searchRecipe, previewPlan, detailRequest } =
    workspace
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
  let detailPlan = null
  if (recipe && current) {
    try {
      detailPlan =
        editor.mode === "preview"
          ? previewPlan
          : calculatePlan({
              recipe,
              requiredQuantity: current.quantity,
              selectedRecipeIds: current.selectedRecipeIds,
            })
    } catch {
      detailPlan = null
    }
  }
  const calculationFailure =
    "必要素材の計算に失敗しました。変更は反映されていません。"

  const changeRecipe = (itemId: string, selectedRecipeId: string) => {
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
  }

  const openRecipe = (id: string, candidate: CraftCandidate) => {
    if (state.registered.some((product) => product.recipeId === id)) return
    setLocalError(null)
    openDetail()
    void searchRecipe(id, candidate)
  }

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
            registeredRecipeIds={state.registered.map(
              (product) => product.recipeId,
            )}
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
            onSelect={(recipeId) => {
              setLocalError(null)
              dispatch({ type: "selectRegistered", recipeId })
              if (
                detailRequest ||
                editor.mode !== "registered" ||
                editor.recipeId !== recipeId ||
                !showDetail
              )
                openDetail()
            }}
            onClear={() => {
              dispatch({ type: "clearRegistered" })
              setLocalError(null)
            }}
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
            onQuantityChange={(quantity) => {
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
            }}
            onRecipeChange={changeRecipe}
            onAdd={() => {
              if (!detailRequest) dispatch({ type: "addPreview" })
            }}
            onRemove={() => {
              if (editor.mode === "registered")
                dispatch({
                  type: "removeRegistered",
                  recipeId: editor.recipeId,
                })
            }}
          />
        </Stack>
      </section>
    </div>
  )
}
