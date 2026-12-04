"use client";

import { Button, Group, NavLink, Paper, Stack, Text, Title } from "@mantine/core";
import type { Recipe } from "@/domain/bom/model";
import type { PlannedProduct } from "@/domain/planning/model";

export interface CraftListPanelProps {
  readonly products: readonly PlannedProduct[];
  readonly recipes: Readonly<Record<string, Recipe>>;
  readonly selectedRecipeId?: string;
  readonly onSelect: (recipeId: string) => void;
  readonly onClear: () => void;
}

export function CraftListPanel({ products, recipes, selectedRecipeId, onSelect, onClear }: CraftListPanelProps) {
  return (
    <Paper>
      <Stack>
        <Title order={2} size="h4">製作リスト</Title>
        {products.length === 0 ? (
          <Text c="dimmed">登録された製作品はありません。</Text>
        ) : (
          <>
            <Stack gap={0}>
              {products.map((product) => {
                const recipe = recipes[product.recipeId];
                const active = selectedRecipeId === product.recipeId;
                return (
                  <NavLink
                    key={product.recipeId}
                    component="button"
                    type="button"
                    active={active}
                    variant="light"
                    aria-current={active ? "true" : undefined}
                    onClick={() => onSelect(product.recipeId)}
                    label={
                      <Stack gap={0}>
                        <Text style={{ overflowWrap: "anywhere" }}>{recipe?.itemName ?? "アイテム名未取得"}</Text>
                        <Group justify="space-between" align="center" gap="xs" wrap="wrap">
                          <Text size="xs" c="dimmed">{recipe?.job ?? "ジョブ未取得"} · Lv. {recipe?.craftLevel ?? "—"}</Text>
                          <Text size="sm" style={{ whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>× {product.quantity}</Text>
                        </Group>
                      </Stack>
                    }
                  />
                );
              })}
            </Stack>
            <Button variant="subtle" color="red" onClick={onClear}>すべて削除</Button>
          </>
        )}
      </Stack>
    </Paper>
  );
}
