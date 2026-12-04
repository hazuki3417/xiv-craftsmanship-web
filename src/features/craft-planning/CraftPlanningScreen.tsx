"use client";

import { useState } from "react";
import { usePlanningScroll } from "./usePlanningScroll";
import {
  Button, Stack,
} from "@mantine/core";
import { calculatePlan } from "@/domain/bom/calculate";
import type { PlannedProduct } from "@/domain/planning/model";
import type { PlanningWorkspace } from "@/features/workspace/usePlanningWorkspace";
import { CraftDetailPanel } from "./CraftDetailPanel/CraftDetailPanel";
import { CraftSearchPanel } from "./CraftSearchPanel/CraftSearchPanel";
import { CraftListPanel } from "./CraftListPanel/CraftListPanel";
import { searchCrafts, type CraftCandidate } from "@/infrastructure/api/searchCrafts";
import styles from "./craftPlanning.module.css";

export function CraftPlanningScreen({ workspace, visible = true }: { readonly workspace: PlanningWorkspace; readonly visible?: boolean }) {
  const { state, recipes, dispatch, searchRecipe, previewPlan } = workspace;
  const [localError, setLocalError] = useState<string | null>(null);
  const editor = state.editor;
  const scroll = usePlanningScroll({ state, visible });
  const { showDetail, openDetail, returnToList, listPane, detailPane, listViewport, bomViewport } = scroll;
  const current: PlannedProduct | undefined = editor.mode === "preview"
    ? editor.product
    : editor.mode === "registered"
      ? state.registered.find((product) => product.recipeId === editor.recipeId)
      : undefined;
  const recipe = current ? recipes[current.recipeId] : undefined;
  let detailPlan = null;
  if (recipe && current) {
    try {
      detailPlan = editor.mode === "preview"
        ? previewPlan
        : calculatePlan({
            recipe, requiredQuantity: current.quantity, selectedRecipeIds: current.selectedRecipeIds,
          });
    } catch {
      detailPlan = null;
    }
  }
  const duplicate = editor.mode === "preview" && state.registered.some((item) => item.recipeId === editor.product.recipeId);

  const changeRecipe = (itemId: string, selectedRecipeId: string) => {
    if (!recipe || !current) return;
    try {
      calculatePlan({
        recipe,
        requiredQuantity: current.quantity,
        selectedRecipeIds: { ...current.selectedRecipeIds, [itemId]: selectedRecipeId },
      });
    } catch {
      setLocalError("この選択ではBOMを正しく計算できません。ほかのレシピを選択してください。");
      return;
    }
    setLocalError(null);
    if (editor.mode === "preview") dispatch({ type: "selectPreviewRecipe", itemId, recipeId: selectedRecipeId });
    if (editor.mode === "registered") dispatch({
      type: "selectRegisteredRecipe", recipeId: editor.recipeId, itemId, selectedRecipeId,
    });
  };

  const openRecipe = (id: string, candidate: CraftCandidate) => {
    setLocalError(null);
    void searchRecipe(id, candidate);
  };

  return (
    <div className={styles.panes}>
        <section ref={listPane} className={`${styles.listPane} ${showDetail ? styles.compactHide : ""}`}>
          <Stack gap="md" className={styles.listStack}>
            <CraftSearchPanel search={searchCrafts} onSelect={openRecipe} />
            <CraftListPanel
              viewportRef={listViewport}
              products={state.registered}
              recipes={recipes}
              selectedRecipeId={editor.mode === "registered" ? editor.recipeId : undefined}
              onSelect={(recipeId) => {
                setLocalError(null);
                dispatch({ type: "selectRegistered", recipeId });
                if (editor.mode !== "registered" || editor.recipeId !== recipeId || !showDetail) openDetail();
              }}
              onClear={() => {
                dispatch({ type: "clearRegistered" });
                setLocalError(null);
              }}
            />
          </Stack>
        </section>
        <section ref={detailPane} className={`${styles.detailPane} ${!showDetail ? styles.compactHide : ""}`}>
          <Stack gap="md" className={styles.detailStack}>
            <Button variant="subtle" className={styles.compactBack} onClick={returnToList}>
              ← 製作リストへ戻る
            </Button>
            <CraftDetailPanel
              bomViewportRef={bomViewport}
              mode={editor.mode}
              product={current}
              recipe={recipe}
              plan={detailPlan}
              duplicate={duplicate}
              error={localError}
              onQuantityChange={(quantity) => {
                if (editor.mode === "preview") dispatch({ type: "setPreviewQuantity", quantity });
                if (editor.mode === "registered") dispatch({ type: "setRegisteredQuantity", recipeId: editor.recipeId, quantity });
              }}
              onRecipeChange={changeRecipe}
              onAdd={() => dispatch({ type: "addPreview" })}
              onRemove={() => {
                if (editor.mode === "registered") dispatch({ type: "removeRegistered", recipeId: editor.recipeId });
              }}
            />
          </Stack>
        </section>
    </div>
  );
}
