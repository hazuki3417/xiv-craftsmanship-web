"use client"

import {
  CloseButton,
  Combobox,
  Divider,
  Group,
  Loader,
  Paper,
  ScrollArea,
  Stack,
  Text,
  TextInput,
  Title,
  useCombobox,
  type TextInputProps,
} from "@mantine/core"
import { IconSearch } from "@tabler/icons-react"
import { memo, useEffect, useRef, useState, type Ref } from "react"
import scrollStyles from "@/ui/scrollArea.module.css"
import styles from "./craftSearchPanel.module.css"
import type {
  CraftCandidate,
  CraftSearch,
  CraftSearchResult,
} from "@/infrastructure/api/searchCrafts"

export type SearchState =
  | { status: "idle" | "waiting" | "loading" | "error" }
  | ({ status: "success" } & CraftSearchResult)

export interface CraftSearchPanelProps {
  readonly search: CraftSearch
  readonly registeredRecipeIds?: readonly string[]
  readonly onSelect: (recipeId: string, candidate: CraftCandidate) => void
}

export const CraftSearchPanel = memo(function CraftSearchPanel({
  search,
  onSelect,
  registeredRecipeIds = [],
}: CraftSearchPanelProps) {
  const [query, setQuery] = useState("")
  const [composing, setComposing] = useState(false)
  const [result, setResult] = useState<SearchState>({ status: "idle" })
  const input = useRef<HTMLInputElement>(null)
  const generation = useRef(0)
  const active = useRef<AbortController | null>(null)
  const wantsDropdown = useRef(false)
  const combobox = useCombobox({
    onDropdownClose: () => {
      wantsDropdown.current = false
      combobox.resetSelectedOption()
    },
  })

  const invalidate = () => {
    generation.current++
    active.current?.abort()
    setResult({ status: query.trim() ? "waiting" : "idle" })
  }

  // The combobox store changes identity across renders; request lifetime follows input and IME state.
  // biome-ignore lint/correctness/useExhaustiveDependencies: dropdown state must not restart the request.
  useEffect(() => {
    if (!query.trim() || composing) return
    const sequence = ++generation.current
    const controller = new AbortController()
    active.current = controller
    const timer = setTimeout(() => {
      if (sequence !== generation.current) return
      setResult({ status: "loading" })
      if (wantsDropdown.current) combobox.openDropdown()
      void search(query.trim(), controller.signal).then(
        (response) => {
          if (sequence === generation.current && !controller.signal.aborted)
            setResult({ status: "success", ...response })
        },
        () => {
          if (sequence === generation.current && !controller.signal.aborted)
            setResult({ status: "error" })
        },
      )
    }, 300)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query, composing, search])

  const updateQuery = (value: string) => {
    if (value === query) return
    invalidate()
    setQuery(value)
    setResult({ status: value.trim() ? "waiting" : "idle" })
    combobox.closeDropdown()
    wantsDropdown.current = !!value.trim()
  }

  const reopen = () => {
    if (!query.trim() || composing) return
    wantsDropdown.current = true
    if (
      result.status === "loading" ||
      result.status === "success" ||
      result.status === "error"
    )
      combobox.openDropdown()
  }

  return (
    <CraftSearchPanelView
      query={query}
      result={result}
      registeredRecipeIds={registeredRecipeIds}
      combobox={combobox}
      inputRef={input}
      onClear={() => {
        updateQuery("")
        input.current?.focus()
      }}
      onOptionSubmit={(id) => {
        if (registeredRecipeIds.includes(id) || result.status !== "success")
          return
        combobox.closeDropdown()
        const candidate = result.items.find((item) => item.recipeId === id)
        if (candidate) onSelect(id, candidate)
      }}
      inputProps={{
        onChange: (event) => updateQuery(event.currentTarget.value),
        onCompositionStart: () => {
          invalidate()
          setComposing(true)
          combobox.closeDropdown()
        },
        onCompositionEnd: (event) => {
          updateQuery(event.currentTarget.value)
          setComposing(false)
          wantsDropdown.current = !!event.currentTarget.value.trim()
        },
        onFocus: reopen,
        onClick: reopen,
        onBlur: () => {
          wantsDropdown.current = false
          combobox.closeDropdown()
        },
        onKeyDown: (event) => {
          if (event.key === "Escape") wantsDropdown.current = false
          if (event.key === "ArrowDown") reopen()
        },
      }}
    />
  )
})

interface CraftSearchPanelViewProps {
  readonly query: string
  readonly result: SearchState
  readonly registeredRecipeIds?: readonly string[]
  readonly combobox: ReturnType<typeof useCombobox>
  readonly inputRef?: Ref<HTMLInputElement>
  readonly inputProps?: Pick<
    TextInputProps,
    | "onChange"
    | "onCompositionStart"
    | "onCompositionEnd"
    | "onFocus"
    | "onClick"
    | "onBlur"
    | "onKeyDown"
    | "readOnly"
  >
  readonly onClear?: () => void
  readonly onOptionSubmit?: (id: string) => void
}

export function CraftSearchPanelView({
  query,
  result,
  registeredRecipeIds = [],
  combobox,
  inputRef,
  inputProps,
  onClear,
  onOptionSubmit,
}: CraftSearchPanelViewProps) {
  const registered = new Set(registeredRecipeIds)
  return (
    <Paper>
      <Stack>
        <Title order={2} size="h4">
          製作品検索
        </Title>
        <Combobox
          store={combobox}
          onOptionSubmit={onOptionSubmit}
          keepMounted={false}
          middlewares={{ flip: true, shift: true, size: true }}
        >
          <Combobox.Target>
            <TextInput
              {...inputProps}
              ref={inputRef}
              aria-label="アイテム名"
              placeholder="アイテム名"
              value={query}
              leftSection={<IconSearch size={14} aria-hidden />}
              rightSection={
                query ? (
                  <CloseButton
                    size="xs"
                    aria-label="検索をクリア"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={onClear}
                  />
                ) : null
              }
            />
          </Combobox.Target>
          <Combobox.Dropdown>
            <Combobox.Options>
              {result.status === "loading" && (
                <Combobox.Empty>
                  <Group justify="center" gap="xs" role="status">
                    <Loader size="xs" />
                    <Text size="xs">検索中...</Text>
                  </Group>
                </Combobox.Empty>
              )}
              {result.status === "error" && (
                <Combobox.Empty>
                  <Text size="xs" c="red" ta="center" role="alert">
                    検索に失敗しました
                  </Text>
                </Combobox.Empty>
              )}
              {result.status === "success" &&
                (result.items.length === 0 ? (
                  <Combobox.Empty>
                    <Text size="xs" c="dimmed" ta="center" role="status">
                      該当する製作品がありません
                    </Text>
                  </Combobox.Empty>
                ) : (
                  <ScrollArea.Autosize
                    mah="min(240px, 40dvh)"
                    type="auto"
                    scrollbars="y"
                    scrollbarSize="var(--app-scrollbar-size)"
                    classNames={{
                      root: `${scrollStyles.area} ${scrollStyles.dropdown}`,
                      viewport: scrollStyles.viewport,
                    }}
                  >
                    {result.items.map((item) => (
                      <Combobox.Option
                        key={item.recipeId}
                        value={item.recipeId}
                        disabled={registered.has(item.recipeId)}
                        className={styles.option}
                      >
                        <Stack gap={0}>
                          <Text style={{ overflowWrap: "anywhere" }}>
                            {item.name}
                          </Text>
                          <Group justify="space-between" gap="xs">
                            <Text size="xs" c="dimmed">
                              {item.job} · Lv. {item.craftLevel}
                            </Text>
                            {registered.has(item.recipeId) && (
                              <Text size="xs" c="dimmed" ml="auto">
                                製作リストに追加済み
                              </Text>
                            )}
                          </Group>
                        </Stack>
                      </Combobox.Option>
                    ))}
                  </ScrollArea.Autosize>
                ))}
            </Combobox.Options>
            {result.status === "success" && result.hasMore && (
              <>
                <Divider mt="xs" />
                <Text py="xs" size="xs" c="dimmed" ta="center" role="status">
                  検索結果の一部を表示しています
                </Text>
              </>
            )}
          </Combobox.Dropdown>
        </Combobox>
      </Stack>
    </Paper>
  )
}
