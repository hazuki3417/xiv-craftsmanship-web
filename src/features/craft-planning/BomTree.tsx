"use client";

import { Box, Group, Select, Stack, Text } from "@mantine/core";
import type { Material, Recipe } from "@/domain/bom/model";
import type { BomOccurrence, CalculatedPlan } from "@/domain/bom/calculate";
import styles from "./craftPlanning.module.css";

const categoryLabels = {
  intermediate: "中間素材",
  leaf: "末端素材",
  crystal: "クリスタル",
};

function Branch({
  source, occurrence, path, onRecipeChange,
}: {
  readonly source: Material;
  readonly occurrence: BomOccurrence;
  readonly path: string;
  readonly onRecipeChange: (itemId: string, recipeId: string) => void;
}) {
  const selected = source.recipes.find((candidate) => candidate.recipeId === occurrence.selectedRecipeId);
  const choices = source.recipes.map((candidate) => ({
    value: candidate.recipeId,
    label: `${candidate.job} · ${candidate.pieces}個/回 · ${candidate.recipeId}`,
  }));
  const line = (
    <Group justify="space-between" align="flex-start" gap="sm" wrap="nowrap">
      <Box style={{ minWidth: 0 }}>
        <Text fw={500} style={{ overflowWrap: "anywhere" }}>{occurrence.itemName}</Text>
        <Text size="xs" c="dimmed">{categoryLabels[occurrence.category]}</Text>
      </Box>
      <Text fw={700} className={styles.quantity}>× {occurrence.requiredQuantity.toLocaleString("ja-JP")}</Text>
    </Group>
  );
  const body = (
    <>
      {source.recipes.length > 1 && occurrence.selectedRecipeId && (
        <Select
          size="xs"
          mt="xs"
          label={`${occurrence.itemName}の製作レシピ`}
          value={occurrence.selectedRecipeId}
          onChange={(recipeId) => { if (recipeId) onRecipeChange(occurrence.itemId, recipeId); }}
          data={choices}
          allowDeselect={false}
        />
      )}
      {source.recipes.length === 1 && selected && (
        <Text size="xs" c="dimmed" mt="xs">
          {selected.job} · {selected.pieces}個/回 · {selected.recipeId}
        </Text>
      )}
      {selected && occurrence.children.length > 0 && (
        <Stack gap="xs" mt="sm" className={styles.children}>
          {occurrence.children.map((child, index) => (
            <Branch
              key={`${path}/${index}/${child.itemId}`}
              path={`${path}/${index}`}
              source={selected.materials[index]}
              occurrence={child}
              onRecipeChange={onRecipeChange}
            />
          ))}
        </Stack>
      )}
    </>
  );
  if (occurrence.category === "intermediate") {
    return (
      <details className={styles.branch} open>
        <summary className={styles.branchSummary}>{line}</summary>
        <Box className={styles.branchBody}>{body}</Box>
      </details>
    );
  }
  return <Box className={styles.leaf}>{line}</Box>;
}

export interface BomTreeProps {
  readonly recipe: Recipe;
  readonly plan: CalculatedPlan;
  readonly onRecipeChange: (itemId: string, recipeId: string) => void;
}

export function BomTree({ recipe, plan, onRecipeChange }: BomTreeProps) {
  return (
    <Stack gap="xs">
      <Group justify="space-between">
        <Text fw={600}>必要素材の内訳</Text>
        <Text size="sm" c="dimmed">完成品の製作 {plan.craftingRounds.toLocaleString("ja-JP")} 回</Text>
      </Group>
      {plan.materials.map((node, index) => (
        <Branch
          key={`root/${index}/${node.itemId}`}
          path={`root/${index}`}
          source={recipe.materials[index]}
          occurrence={node}
          onRecipeChange={onRecipeChange}
        />
      ))}
      {plan.materials.length === 0 && (
        <Text c="dimmed" size="sm">このレシピに必要な素材はありません。</Text>
      )}
    </Stack>
  );
}
