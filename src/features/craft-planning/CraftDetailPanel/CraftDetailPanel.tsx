"use client"

import { memo, useEffect, useId, useState, type Ref } from "react"
import {
  Button,
  Collapse,
  Loader,
  Divider,
  Group,
  Paper,
  ScrollArea,
  Stack,
  Text,
  Title,
  UnstyledButton,
} from "@mantine/core"
import { IconChevronDown } from "@tabler/icons-react"
import type { CalculatedPlan } from "@/domain/bom/calculate"
import type { Recipe } from "@/domain/bom/model"
import type { EditorSelection, PlannedProduct } from "@/domain/planning/model"
import type { DetailRequest } from "@/features/workspace/usePlanningWorkspace"
import { BomTree } from "../BomTree"
import { QuantityEditor } from "../QuantityEditor"
import scrollStyles from "@/ui/scrollArea.module.css"
import styles from "./craftDetailPanel.module.css"

export interface CraftDetailPanelProps {
  readonly initialBreakdownExpanded?: boolean
  readonly initiallyCollapsedBomPaths?: readonly string[]
  readonly initiallyOpenRecipeMenuPath?: string
  readonly mode: EditorSelection["mode"]
  readonly product?: PlannedProduct
  readonly recipe?: Recipe
  readonly plan: CalculatedPlan | null
  readonly bomViewportRef?: Ref<HTMLDivElement>
  readonly request?: DetailRequest | null
  readonly error?: string | null
  readonly onQuantityChange: (quantity: number) => boolean
  readonly onRecipeChange: (itemId: string, recipeId: string) => void
  readonly onAdd: () => void
  readonly onRemove: () => void
}

export const CraftDetailPanel = memo(function CraftDetailPanel({
  mode,
  product,
  recipe,
  plan,
  bomViewportRef,
  request,
  error,
  onQuantityChange,
  onRecipeChange,
  onAdd,
  onRemove,
  initialBreakdownExpanded = false,
  initiallyCollapsedBomPaths,
  initiallyOpenRecipeMenuPath,
}: CraftDetailPanelProps) {
  const [expanded, setExpanded] = useState(initialBreakdownExpanded)
  const breakdownId = useId()
  useEffect(() => {
    if (mode === "none") setExpanded(false)
  }, [mode])
  const registered = mode === "registered"
  const selected = mode !== "none"
  const ready = !request && selected && !!product && !!recipe && !!plan
  const output = plan && recipe ? plan.craftingRounds * recipe.pieces : 0
  const breakdown =
    ready && recipe && plan && product
      ? ([
          ["1回あたりの完成個数", recipe.pieces, "個"],
          ["製作回数", plan.craftingRounds, "回"],
          ["完成数量", output, "個"],
          ["余剰数量", output - product.quantity, "個"],
        ] as const)
      : []

  return (
    <Paper className={styles.panel}>
      <Stack className={styles.content}>
        <Stack>
          <Group justify="space-between" align="flex-start" wrap="nowrap">
            <Stack gap={0} style={{ flex: 1, minWidth: 0 }}>
              <Title order={2} size="h4" style={{ overflowWrap: "anywhere" }}>
                {selected
                  ? (request?.candidate.name ??
                    recipe?.itemName ??
                    "アイテム名未取得")
                  : "-"}
              </Title>
              <Text size="xs" c="dimmed">
                {selected
                  ? (request?.candidate.job ?? recipe?.job ?? "ジョブ未取得")
                  : "-"}{" "}
                · Lv.{" "}
                {selected
                  ? (request?.candidate.craftLevel ?? recipe?.craftLevel ?? "-")
                  : "-"}
              </Text>
            </Stack>
            <Button
              variant={registered ? "subtle" : "filled"}
              color={registered ? "red" : undefined}
              disabled={registered ? !product : !ready}
              aria-label={
                registered ? "製作リストから削除" : "製作リストに追加"
              }
              style={{ flexShrink: 0 }}
              onClick={registered ? onRemove : onAdd}
            >
              {registered ? "削除" : "追加"}
            </Button>
          </Group>
          <Divider />
          {!selected ? (
            <Text c="dimmed">製作品を選択してください</Text>
          ) : !ready || !product || !recipe || !plan ? null : (
            <div>
              <QuantityEditor
                key={product.recipeId}
                quantity={product.quantity}
                onCommit={onQuantityChange}
                action={
                  <UnstyledButton
                    type="button"
                    className={styles.breakdownTrigger}
                    aria-expanded={expanded}
                    aria-controls={breakdownId}
                    onClick={() => setExpanded((previous) => !previous)}
                  >
                    <Text size="xs" c="dimmed" component="span">
                      計算内訳
                    </Text>
                    <IconChevronDown
                      size={14}
                      aria-hidden
                      className={expanded ? styles.expandedChevron : undefined}
                    />
                  </UnstyledButton>
                }
              />
              <Collapse expanded={expanded} id={breakdownId}>
                <Stack gap="xs" pt="xs">
                  {breakdown.map(([label, value, unit]) => (
                    <Group key={label} justify="space-between" wrap="nowrap">
                      <Text size="xs" c="dimmed">
                        {label}
                      </Text>
                      <Text
                        size="xs"
                        style={{
                          whiteSpace: "nowrap",
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        {value.toLocaleString("ja-JP")}
                        {unit}
                      </Text>
                    </Group>
                  ))}
                </Stack>
              </Collapse>
            </div>
          )}
        </Stack>
        {selected && !ready && (
          <Stack
            className={styles.status}
            align="center"
            justify="center"
            gap="xs"
          >
            {request?.status === "loading" ? (
              <Stack align="center" gap="xs" role="status">
                <Loader size="xs" />
                <Text size="xs" c="dimmed">
                  取得中...
                </Text>
              </Stack>
            ) : (
              <Text c="red" ta="center" role="alert">
                {request?.status === "fetchError"
                  ? "製作品の詳細取得に失敗しました"
                  : "必要素材の計算に失敗しました"}
              </Text>
            )}
          </Stack>
        )}
        {ready && recipe && plan && (
          <>
            <Divider />
            <ScrollArea
              className={styles.bom}
              viewportRef={bomViewportRef}
              type="auto"
              scrollbars="y"
              scrollbarSize="var(--app-scrollbar-size)"
              classNames={{
                root: scrollStyles.area,
                viewport: scrollStyles.viewport,
              }}
              viewportProps={{
                "aria-label": "必要素材の内訳",
                role: "region",
                tabIndex: 0,
              }}
            >
              <Stack>
                {error && (
                  <Text c="red" size="xs" role="alert">
                    {error}
                  </Text>
                )}
                <BomTree
                  recipe={recipe}
                  plan={plan}
                  onRecipeChange={onRecipeChange}
                  initiallyCollapsedPaths={initiallyCollapsedBomPaths}
                  initiallyOpenRecipeMenuPath={initiallyOpenRecipeMenuPath}
                />
              </Stack>
            </ScrollArea>
          </>
        )}
      </Stack>
    </Paper>
  )
})
