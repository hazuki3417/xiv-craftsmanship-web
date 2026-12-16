"use client"

import { memo, useEffect, useMemo, useRef } from "react"
import {
  Group,
  Menu,
  Stack,
  Text,
  Tree,
  UnstyledButton,
  useTree,
  type TreeNodeData,
  type RenderTreeNodePayload,
} from "@mantine/core"
import {
  IconCheck,
  IconChevronDown,
  IconChevronRight,
} from "@tabler/icons-react"
import type { Material, Recipe } from "@/domain/bom/model"
import type { BomOccurrence, CalculatedPlan } from "@/domain/bom/calculate"

interface BomNode extends TreeNodeData {
  readonly occurrence: BomOccurrence
  readonly selected?: Recipe
  readonly choices: readonly Recipe[]
  children: BomNode[]
}

const recipeLabel = (recipe: Recipe) =>
  `${recipe.job} · Lv. ${recipe.craftLevel ?? "-"}`

/** Expand occurrences, not unique items. Quantity and selected recipe are not identity. */
export function toBomNodes(
  materials: readonly Material[],
  occurrences: readonly BomOccurrence[],
  parent = "",
): BomNode[] {
  const seen = new Map<string, number>()
  return occurrences.map((occurrence, index) => {
    const source = materials[index]
    const ordinal = seen.get(occurrence.itemId) ?? 0
    seen.set(occurrence.itemId, ordinal + 1)
    const value = `${parent}/${encodeURIComponent(occurrence.itemId)}:${ordinal}`
    const selected = source.recipes.find(
      (candidate) => candidate.recipeId === occurrence.selectedRecipeId,
    )
    return {
      value,
      label: occurrence.itemName,
      occurrence,
      selected,
      choices: source.recipes,
      children: selected
        ? toBomNodes(selected.materials, occurrence.children, value)
        : [],
    }
  })
}

const expandableValues = (nodes: readonly BomNode[]): string[] =>
  nodes.flatMap((node) =>
    node.children.length
      ? [node.value, ...expandableValues(node.children)]
      : [],
  )

function RecipeMenu({
  node,
  onRecipeChange,
  initiallyOpened,
}: {
  node: BomNode
  onRecipeChange: BomTreeProps["onRecipeChange"]
  initiallyOpened: boolean
}) {
  if (!node.selected) return null
  const selected = node.selected
  if (node.choices.length <= 1)
    return (
      <Text size="xs" c="dimmed">
        {recipeLabel(selected)}
      </Text>
    )
  const label = (candidate: Recipe) => {
    const same = node.choices.filter(
      (choice) => recipeLabel(choice) === recipeLabel(candidate),
    )
    if (same.length <= 1) return recipeLabel(candidate)
    const pieces = `${recipeLabel(candidate)} · ${candidate.pieces}個/回`
    return same.filter((choice) => choice.pieces === candidate.pieces).length >
      1
      ? `${pieces} · ${candidate.recipeId}`
      : pieces
  }
  return (
    <Menu position="bottom-start" withinPortal defaultOpened={initiallyOpened}>
      <Menu.Target>
        <UnstyledButton
          aria-label={`${node.occurrence.itemName}の製作レシピ: ${label(selected)}`}
          onClick={(event) => event.stopPropagation()}
          onKeyDown={(event) => event.stopPropagation()}
        >
          <Group gap={4} wrap="nowrap">
            <Text size="xs" c="dimmed" style={{ overflowWrap: "anywhere" }}>
              {label(selected)}
            </Text>
            <IconChevronDown
              size={12}
              style={{ flexShrink: 0, color: "var(--mantine-color-dimmed)" }}
              aria-hidden
            />
          </Group>
        </UnstyledButton>
      </Menu.Target>
      <Menu.Dropdown
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => event.stopPropagation()}
      >
        {node.choices.map((candidate) => (
          <Menu.Item
            key={candidate.recipeId}
            aria-current={
              candidate.recipeId === selected.recipeId ? "true" : undefined
            }
            rightSection={
              candidate.recipeId === selected.recipeId ? (
                <IconCheck size={14} aria-hidden />
              ) : undefined
            }
            onClick={() => {
              if (candidate.recipeId !== selected.recipeId)
                onRecipeChange(node.occurrence.itemId, candidate.recipeId)
            }}
          >
            {label(candidate)}
          </Menu.Item>
        ))}
      </Menu.Dropdown>
    </Menu>
  )
}

export interface BomTreeProps {
  readonly initiallyCollapsedPaths?: readonly string[]
  readonly initiallyOpenRecipeMenuPath?: string
  readonly recipe: Recipe
  readonly plan: CalculatedPlan
  readonly onRecipeChange: (itemId: string, recipeId: string) => void
}

function MaterialTree({
  recipe,
  plan,
  onRecipeChange,
  initiallyCollapsedPaths,
  initiallyOpenRecipeMenuPath,
}: BomTreeProps) {
  // Mantine Tree initializes its controller when data changes. Keep the data
  // reference stable across controller-only renders to avoid reinitialization loops.
  const nodes = useMemo(
    () => toBomNodes(recipe.materials, plan.materials),
    [recipe.materials, plan.materials],
  )
  const values = useMemo(() => expandableValues(nodes), [nodes])
  const signature = JSON.stringify(values)
  const initialExpandedState = useMemo(
    () =>
      Object.fromEntries(
        values.map((value) => [
          value,
          !initiallyCollapsedPaths?.includes(value),
        ]),
      ),
    [values, initiallyCollapsedPaths],
  )
  const tree = useTree({ initialExpandedState })
  const { expandedState, setExpandedState } = tree
  const appliedSignature = useRef(signature)
  // The controller setter may change identity on every render. Only reconcile when
  // the actual expandable paths change, not when a node is toggled or quantity changes.
  useEffect(() => {
    if (appliedSignature.current === signature) return
    appliedSignature.current = signature
    const paths = JSON.parse(signature) as string[]
    setExpandedState(
      Object.fromEntries(
        paths.map((value) => [value, expandedState[value] ?? true]),
      ),
    )
  }, [signature, expandedState, setExpandedState])

  const renderNode = ({
    node,
    expanded,
    hasChildren,
    elementProps,
  }: RenderTreeNodePayload) => {
    const material = node as BomNode
    const Chevron = expanded ? IconChevronDown : IconChevronRight
    return (
      <Group {...elementProps} align="flex-start" wrap="nowrap" gap="xs">
        <span
          style={{
            width: 14,
            flexShrink: 0,
            color: "var(--mantine-color-dimmed)",
          }}
        >
          {hasChildren && <Chevron size={14} aria-hidden />}
        </span>
        <Stack gap={0} style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ overflowWrap: "anywhere" }}>
            {material.occurrence.itemName}
          </Text>
          <RecipeMenu
            node={material}
            onRecipeChange={onRecipeChange}
            initiallyOpened={material.value === initiallyOpenRecipeMenuPath}
          />
        </Stack>
        <Text
          style={{
            whiteSpace: "nowrap",
            fontVariantNumeric: "tabular-nums",
            flexShrink: 0,
          }}
        >
          × {material.occurrence.requiredQuantity.toLocaleString("ja-JP")}
        </Text>
      </Group>
    )
  }

  return (
    <Tree
      data={nodes}
      tree={tree}
      selectOnClick={false}
      expandOnClick
      renderNode={renderNode}
    />
  )
}

export const BomTree = memo(function BomTree(props: BomTreeProps) {
  return (
    <Stack gap="xs">
      <Text fw={600}>必要素材の内訳</Text>
      {props.plan.materials.length === 0 ? (
        <Text c="dimmed">このレシピに必要な素材はありません。</Text>
      ) : (
        <MaterialTree key={props.recipe.recipeId} {...props} />
      )}
    </Stack>
  )
})
