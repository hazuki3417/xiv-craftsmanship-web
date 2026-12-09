"use client"

import {
  Button,
  Group,
  NavLink,
  Paper,
  ScrollArea,
  Stack,
  Text,
  Title,
} from "@mantine/core"
import type { Ref } from "react"
import type { Recipe } from "@/domain/bom/model"
import type { PlannedProduct } from "@/domain/planning/model"
import scrollStyles from "@/ui/scrollArea.module.css"
import styles from "./craftListPanel.module.css"

export interface CraftListPanelProps {
  readonly products: readonly PlannedProduct[]
  readonly recipes: Readonly<Record<string, Recipe>>
  readonly selectedRecipeId?: string
  readonly viewportRef?: Ref<HTMLDivElement>
  readonly onSelect: (recipeId: string) => void
  readonly onClear: () => void
}

export function CraftListPanel({
  products,
  recipes,
  selectedRecipeId,
  viewportRef,
  onSelect,
  onClear,
}: CraftListPanelProps) {
  return (
    <Paper className={styles.panel}>
      <Stack className={styles.content}>
        <Group justify="space-between" wrap="nowrap" className={styles.header}>
          <Title order={2} size="h4">
            製作リスト
          </Title>
          <Button
            variant="subtle"
            color="red"
            disabled={products.length === 0}
            onClick={onClear}
          >
            すべて削除
          </Button>
        </Group>
        <ScrollArea
          viewportRef={viewportRef}
          type="auto"
          scrollbars="y"
          scrollbarSize="var(--app-scrollbar-size)"
          classNames={{
            root: scrollStyles.area,
            viewport: scrollStyles.viewport,
          }}
          className={styles.list}
          viewportProps={{
            role: "region",
            "aria-label": "製作リストのスクロール領域",
            tabIndex: 0,
          }}
        >
          {products.length === 0 ? (
            <Text c="dimmed">製作品が登録されていません</Text>
          ) : (
            <Stack gap={0}>
              {products.map((product) => {
                const recipe = recipes[product.recipeId]
                const active = selectedRecipeId === product.recipeId
                return (
                  <NavLink
                    key={product.recipeId}
                    component="button"
                    type="button"
                    active={active}
                    variant="light"
                    aria-current={active ? "true" : undefined}
                    data-recipe-id={product.recipeId}
                    onClick={() => onSelect(product.recipeId)}
                    label={
                      <Stack gap={0}>
                        <Text style={{ overflowWrap: "anywhere" }}>
                          {recipe?.itemName ?? "アイテム名未取得"}
                        </Text>
                        <Group
                          justify="space-between"
                          align="center"
                          gap="xs"
                          wrap="nowrap"
                        >
                          <Text size="xs" c="dimmed">
                            {recipe?.job ?? "ジョブ未取得"} · Lv.{" "}
                            {recipe?.craftLevel ?? "—"}
                          </Text>
                          <Text
                            size="sm"
                            style={{
                              whiteSpace: "nowrap",
                              fontVariantNumeric: "tabular-nums",
                            }}
                          >
                            × {product.quantity}
                          </Text>
                        </Group>
                      </Stack>
                    }
                  />
                )
              })}
            </Stack>
          )}
        </ScrollArea>
      </Stack>
    </Paper>
  )
}
