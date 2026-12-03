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

/**
 * Stable sibling keys use an item's occurrence number among identical IDs.
 * Reordering different items does not reset branch expansion state.
 */
const identified = <T extends { readonly itemId: string }>(items: readonly T[]) => {
  const seen = new Map<string, number>();
  return items.map((item) => {
    const ordinal = seen.get(item.itemId) ?? 0;
    seen.set(item.itemId, ordinal + 1);
    return { item, key: `${item.itemId}:${ordinal}` };
  });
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
          {identified(occurrence.children).map(({ item: child, key }) => {
            const index = occurrence.children.indexOf(child);
            return (
              <Branch
                key={`${path}/${key}`}
                path={`${path}/${key}`}
                source={selected.materials[index]}
                occurrence={child}
                onRecipeChange={onRecipeChange}
              />
            );
          })}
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
      {identified(plan.materials).map(({ item: node, key }) => {
        const index = plan.materials.indexOf(node);
        return (
          <Branch
            key={`root/${key}`}
            path={`root/${key}`}
            source={recipe.materials[index]}
            occurrence={node}
            onRecipeChange={onRecipeChange}
          />
        );
      })}
      {plan.materials.length === 0 && (
        <Text c="dimmed" size="sm">このレシピに必要な素材はありません。</Text>
      )}
    </Stack>
  );
}
