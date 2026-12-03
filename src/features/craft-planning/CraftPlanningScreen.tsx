"use client";

import { useState } from "react";
import {
  Alert, Badge, Button, Group, Modal, Paper, Stack, Text, TextInput, Title,
} from "@mantine/core";
import { calculatePlan } from "@/domain/bom/calculate";
import type { PlannedProduct } from "@/domain/planning/model";
import { DEMO_RECIPE_ID } from "@/infrastructure/api/recipeGateway";
import type { PlanningWorkspace } from "@/features/workspace/usePlanningWorkspace";
import { BomTree } from "./BomTree";
import { QuantityEditor } from "./QuantityEditor";
import styles from "./craftPlanning.module.css";

const nameOf = (recipeId: string, itemId?: string) =>
  recipeId === DEMO_RECIPE_ID ? "サンプル製作品" : (itemId || recipeId);

export function CraftPlanningScreen({ workspace }: { readonly workspace: PlanningWorkspace }) {
  const { state, recipes, dispatch, searchRecipe, previewPlan } = workspace;
  const [recipeIdInput, setRecipeIdInput] = useState("");
  const [showDetailOnCompact, setShowDetailOnCompact] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const editor = state.editor;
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

  const openRecipe = (id: string) => {
    setLocalError(null);
    setShowDetailOnCompact(true);
    void searchRecipe(id);
  };

  return (
    <>
      <div className={styles.panes}>
        <section className={`${styles.listPane} ${showDetailOnCompact ? styles.compactHide : ""}`}>
          <Stack gap="md">
            <Paper withBorder radius="md" p="lg">
              <Stack gap="sm">
                <Title order={2} size="h4">製作品を探す</Title>
                <Text size="sm" c="dimmed">
                  製作品名での検索APIは未接続です。レシピIDから直接読み込めます。
                </Text>
                <form onSubmit={(event) => {
                  event.preventDefault();
                  if (recipeIdInput.trim()) openRecipe(recipeIdInput.trim());
                }}>
                  <Group align="end">
                    <TextInput
                      label="レシピID"
                      placeholder="レシピIDを入力"
                      value={recipeIdInput}
                      onChange={(event) => setRecipeIdInput(event.currentTarget.value)}
                      style={{ flex: 1 }}
                    />
                    <Button type="submit" disabled={!recipeIdInput.trim()}>読み込む</Button>
                  </Group>
                </form>
                <Button variant="light" onClick={() => openRecipe(DEMO_RECIPE_ID)}>
                  サンプル製作品で操作を試す
                </Button>
              </Stack>
            </Paper>
            <Paper withBorder radius="md" p="lg">
              <Group justify="space-between" mb="md">
                <Title order={2} size="h4">製作リスト</Title>
                <Badge variant="light">{state.registered.length}件</Badge>
              </Group>
              {state.registered.length === 0 ? (
                <Text size="sm" c="dimmed">製作品はまだ登録されていません。</Text>
              ) : (
                <Stack gap="xs">
                  {state.registered.map((product) => (
                    <Button
                      key={product.recipeId}
                      variant={editor.mode === "registered" && editor.recipeId === product.recipeId ? "light" : "subtle"}
                      justify="space-between"
                      fullWidth
                      size="md"
                      onClick={() => {
                        dispatch({ type: "selectRegistered", recipeId: product.recipeId });
                        setShowDetailOnCompact(true);
                      }}
                    >
                      <span className={styles.listLabel}>
                        {nameOf(product.recipeId, recipes[product.recipeId]?.itemId)}
                        {" · × "}{product.quantity}
                      </span>
                    </Button>
                  ))}
                  <Button variant="subtle" color="red" onClick={() => setConfirmClear(true)}>
                    製作リストをすべて削除
                  </Button>
                </Stack>
              )}
            </Paper>
          </Stack>
        </section>
        <section className={`${styles.detailPane} ${!showDetailOnCompact ? styles.compactHide : ""}`}>
          <Stack gap="md">
            <Button variant="subtle" className={styles.compactBack} onClick={() => setShowDetailOnCompact(false)}>
              ← 製作リストへ戻る
            </Button>
            {!current || !recipe || !detailPlan ? (
              <Paper withBorder radius="md" p="xl">
                <Text c="dimmed">
                  {current ? "BOMを表示できません。レシピ情報・選択内容を確認してください。" : "製作品を選択すると、ここに詳細とBOMが表示されます。"}
                </Text>
              </Paper>
            ) : (
              <Paper withBorder radius="md" p="lg">
                <Stack gap="lg">
                  <Group justify="space-between" align="flex-start">
                    <div>
                      <Title order={2} size="h3">{nameOf(recipe.recipeId, recipe.itemId)}</Title>
                      <Text size="sm" c="dimmed">{recipe.job} · {recipe.pieces}個/回 · {recipe.recipeId}</Text>
                    </div>
                    <Badge color={editor.mode === "preview" ? "gray" : "blue"}>
                      {editor.mode === "preview" ? "プレビュー" : "登録済み"}
                    </Badge>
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
                        setShowDetailOnCompact(false);
                      }}>製作リストから削除</Button>
                    )}
                  </Group>
                </Stack>
              </Paper>
            )}
          </Stack>
        </section>
      </div>
      <Modal opened={confirmClear} onClose={() => setConfirmClear(false)} title="製作リストをすべて削除しますか？" centered>
        <Text size="sm" mb="lg">
          登録済み製作品をすべて削除します。調達済みチェックもすべて解除されます。
        </Text>
        <Group justify="flex-end">
          <Button variant="default" onClick={() => setConfirmClear(false)}>キャンセル</Button>
          <Button color="red" onClick={() => {
            dispatch({ type: "clearRegistered" });
            setConfirmClear(false);
          }}>すべて削除する</Button>
        </Group>
      </Modal>
    </>
  );
}
