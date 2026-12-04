"use client";

import { useState } from "react";
import { usePlanningScroll } from "./usePlanningScroll";
import {
  Alert, Button, Group, Stack, Text, Title,
} from "@mantine/core";
import { calculatePlan } from "@/domain/bom/calculate";
import type { PlannedProduct } from "@/domain/planning/model";
import type { PlanningWorkspace } from "@/features/workspace/usePlanningWorkspace";
import { BomTree } from "./BomTree";
import { QuantityEditor } from "./QuantityEditor";
import { CraftSearchPanel } from "./CraftSearchPanel/CraftSearchPanel";
import { CraftListPanel } from "./CraftListPanel/CraftListPanel";
import { searchCrafts, type CraftCandidate } from "@/infrastructure/api/searchCrafts";
import styles from "./craftPlanning.module.css";

const nameOf = (recipeId: string, itemId?: string) =>
  itemId || recipeId;

export function CraftPlanningScreen({ workspace, visible = true }: { readonly workspace: PlanningWorkspace; readonly visible?: boolean }) {
  const { state, recipes, dispatch, searchRecipe, previewPlan } = workspace;
  const [localError, setLocalError] = useState<string | null>(null);
  const editor = state.editor;
  const scroll = usePlanningScroll({ state, visible });
  const { showDetail, openDetail, returnToList, listPane, detailPane, listViewport } = scroll;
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
  const addable = current && editor.mode === "preview" &&
    !state.registered.some((item) => item.recipeId === current.recipeId);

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
                openDetail();
              }}
              onClear={() => {
                dispatch({ type: "clearRegistered" });
                setLocalError(null);
              }}
            />
          </Stack>
        </section>
        <section ref={detailPane} className={`${styles.detailPane} ${!showDetail ? styles.compactHide : ""}`}>
          <Stack gap="md">
            <Button variant="subtle" className={styles.compactBack} onClick={returnToList}>
              ← 製作リストへ戻る
            </Button>
            {!current || !recipe || !detailPlan ? (
              <Stack p="md">
                <Text c="dimmed">
                  {current ? "BOMを表示できません。レシピ情報・選択内容を確認してください。" : "製作品を選択してください。"}
                </Text>
              </Stack>
            ) : (
              <Stack>
                <Stack gap="lg">
                  <Group justify="space-between" align="flex-start">
                    <div>
                      <Title order={2} size="h3">{recipe.itemName ?? nameOf(recipe.recipeId, recipe.itemId)}</Title>
                      <Text c="dimmed">{recipe.job} · {recipe.pieces}個/回</Text>
                    </div>
                  </Group>
                  <QuantityEditor
                    key={current.recipeId + editor.mode}
                    quantity={current.quantity}
                    onCommit={(quantity) => {
                      if (editor.mode === "preview") dispatch({ type: "setPreviewQuantity", quantity });
                      if (editor.mode === "registered") dispatch({ type: "setRegisteredQuantity", recipeId: editor.recipeId, quantity });
                    }}
                  />
                  {localError && <Alert color="red" title="レシピ選択エラー">{localError}</Alert>}
                  <BomTree recipe={recipe} plan={detailPlan} onRecipeChange={changeRecipe} />
                  <Group justify="flex-end" className={styles.actionBar}>
                    {editor.mode === "preview" && (
                      <Button
                        disabled={!addable}
                        onClick={() => {
                          dispatch({ type: "addPreview" });
                        }}
                      >
                        {addable ? "製作リストに追加" : "同じレシピは登録済みです"}
                      </Button>
                    )}
                    {editor.mode === "registered" && (
                      <Button variant="outline" color="red" onClick={() => {
                        dispatch({ type: "removeRegistered", recipeId: editor.recipeId });
                      }}>製作リストから削除</Button>
                    )}
                  </Group>
                </Stack>
              </Stack>
            )}
          </Stack>
        </section>
    </div>
  );
}
