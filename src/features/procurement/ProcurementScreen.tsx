"use client"

import { memo, useMemo, useState, type Ref } from "react"
import { Group, Paper, Progress, Stack, Text, Title } from "@mantine/core"
import { IconCircleCheck, IconInfoCircle } from "@tabler/icons-react"
import type { RequiredMaterial } from "@/domain/bom/aggregate"
import { initialMaterialListView, selectMaterials } from "./materialListView"
import { MaterialList } from "./MaterialList/MaterialList"
import { MaterialListControls } from "./MaterialListControls/MaterialListControls"
import styles from "./procurement.module.css"

export interface ProcurementScreenProps {
  readonly materials: readonly RequiredMaterial[]
  readonly acquiredItemIds: readonly string[]
  readonly hasRegisteredProducts: boolean
  readonly resetNotice?: boolean
  readonly error?: string
  readonly viewportRef?: Ref<HTMLDivElement>
  readonly onToggle: (itemId: string) => void
}

/** Presentation and transient list controls; the workspace owns plan and persistence. */
export const ProcurementScreen = memo(function ProcurementScreen({
  materials,
  acquiredItemIds,
  hasRegisteredProducts,
  resetNotice,
  error,
  viewportRef,
  onToggle,
}: ProcurementScreenProps) {
  const [view, setView] = useState(initialMaterialListView)
  const acquired = useMemo(() => new Set(acquiredItemIds), [acquiredItemIds])
  const count = useMemo(
    () => materials.filter((row) => acquired.has(row.itemId)).length,
    [materials, acquired],
  )
  const unavailable =
    !!error || !hasRegisteredProducts || materials.length === 0
  const visible = useMemo(
    () => (unavailable ? [] : selectMaterials(materials, acquired, view)),
    [unavailable, materials, acquired, view],
  )
  const total = hasRegisteredProducts ? materials.length : 0
  const completed = hasRegisteredProducts ? count : 0
  const progress = total > 0 ? (completed / total) * 100 : 0
  return (
    <Paper className={styles.panel}>
      <Stack className={styles.content}>
        <fieldset className={styles.progressHeader} aria-label="調達状況">
          <Title order={2} size="h4" className={styles.progressTitle}>
            必要素材
          </Title>
          {!unavailable && completed === total ? (
            <Group
              className={styles.progressNotice}
              gap="xs"
              wrap="nowrap"
              align="center"
              c="green"
              role="status"
            >
              <IconCircleCheck
                size={16}
                aria-hidden="true"
                style={{ flexShrink: 0 }}
              />
              <Text size="xs" c="green">
                調達完了
              </Text>
            </Group>
          ) : !unavailable && resetNotice ? (
            <Group
              className={styles.progressNotice}
              gap="xs"
              wrap="nowrap"
              align="center"
              c="dimmed"
              role="status"
            >
              <IconInfoCircle
                size={16}
                aria-hidden="true"
                style={{ flexShrink: 0 }}
              />
              <Text size="xs" c="dimmed">
                調達済みチェックをリセットしました
              </Text>
            </Group>
          ) : null}
          <Text className={styles.progressCount} size="xs" role="status">
            調達済み {error ? "-" : completed} / {error ? "-" : total} 品目
          </Text>
        </fieldset>
        {error ? (
          <Progress.Root
            size="sm"
            role="progressbar"
            aria-label="調達進捗"
            aria-valuetext="算出できません"
          />
        ) : (
          <Progress value={progress} aria-label="調達進捗" size="sm" />
        )}
        <MaterialListControls
          view={view}
          onChange={setView}
          disabled={unavailable}
        />
        <MaterialList
          rows={visible}
          viewportRef={viewportRef}
          acquired={acquired}
          view={view}
          disabled={unavailable}
          onViewChange={setView}
          onToggle={onToggle}
          emptyState={
            error
              ? { kind: "error", message: error }
              : {
                  kind: "empty",
                  message: !hasRegisteredProducts
                    ? "製作品が登録されていません"
                    : materials.length === 0
                      ? "必要素材はありません"
                      : "条件に一致する素材がありません",
                }
          }
        />
      </Stack>
    </Paper>
  )
})
