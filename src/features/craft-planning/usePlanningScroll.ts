"use client"

import { useCallback, useLayoutEffect, useRef, useState } from "react"
import { useMediaQuery } from "@mantine/hooks"
import type { PlanningState } from "@/domain/planning/model"

interface Options {
  readonly state: Pick<PlanningState, "registered" | "editor">
  readonly visible: boolean
  readonly requestId?: string
}

/** Scroll positions are transient view state, never part of the saved plan. */
export function usePlanningScroll({ state, visible, requestId }: Options) {
  const compact = useMediaQuery("(width < 48em)")
  const bounded = useMediaQuery("(min-height: 30em)")
  const [showDetail, setShowDetail] = useState(state.editor.mode !== "none")
  const listPane = useRef<HTMLElement>(null)
  const detailPane = useRef<HTMLElement>(null)
  const listViewport = useRef<HTMLDivElement>(null)
  const bomViewport = useRef<HTMLDivElement>(null)
  const listPosition = useRef(0)
  const listViewportPosition = useRef(0)
  const pendingAdded = useRef<string | null>(null)
  const pendingNavigation = useRef<"list" | "detail" | null>(null)
  const previous = useRef({ state, compact, requestId })
  const selectedId =
    state.editor.mode === "registered"
      ? state.editor.recipeId
      : state.editor.mode === "preview"
        ? state.editor.product.recipeId
        : undefined

  const openDetail = useCallback(() => {
    if (compact && !showDetail) {
      if (bounded)
        listViewportPosition.current = listViewport.current?.scrollTop ?? 0
      else listPosition.current = window.scrollY
    }
    pendingNavigation.current = "detail"
    setShowDetail(true)
    if (showDetail && visible) {
      if (bounded) {
        detailPane.current?.scrollTo({ top: 0 })
        bomViewport.current?.scrollTo({ top: 0 })
      } else if (compact) window.scrollTo({ top: 0 })
      pendingNavigation.current = null
    }
  }, [compact, showDetail, bounded, visible])
  const returnToList = useCallback(() => {
    pendingNavigation.current = "list"
    setShowDetail(false)
  }, [])

  useLayoutEffect(() => {
    const old = previous.current
    previous.current = { state, compact, requestId }
    const oldEditor = old.state.editor
    const oldId =
      oldEditor.mode === "registered"
        ? oldEditor.recipeId
        : oldEditor.mode === "preview"
          ? oldEditor.product.recipeId
          : undefined
    const added =
      state.registered.length > old.state.registered.length &&
      state.editor.mode === "registered" &&
      !old.state.registered.some((product) => product.recipeId === selectedId)
    const cleared =
      old.state.registered.length > 0 && state.registered.length === 0
    if (added && selectedId) pendingAdded.current = selectedId
    if (
      pendingAdded.current &&
      !state.registered.some(
        (product) => product.recipeId === pendingAdded.current,
      )
    ) {
      pendingAdded.current = null
    }
    if (cleared) {
      listPosition.current = 0
      listViewportPosition.current = 0
      listViewport.current?.scrollTo({ top: 0 })
    }
    if (
      !requestId &&
      state.editor.mode === "none" &&
      (oldEditor.mode !== "none" || old.requestId)
    ) {
      bomViewport.current?.scrollTo({ top: 0 })
      pendingNavigation.current = "list"
      setShowDetail(false)
    } else if (compact && !old.compact) {
      setShowDetail(!!requestId || state.editor.mode !== "none")
      pendingNavigation.current =
        !requestId && state.editor.mode === "none" ? "list" : "detail"
    } else if (
      !requestId &&
      !old.requestId &&
      state.editor.mode !== "none" &&
      (selectedId !== oldId ||
        (state.editor.mode === "preview" && oldEditor.mode !== "preview"))
    ) {
      if (compact && !showDetail) {
        if (bounded)
          listViewportPosition.current = listViewport.current?.scrollTop ?? 0
        else listPosition.current = window.scrollY
      }
      pendingNavigation.current = "detail"
      setShowDetail(true)
    }
    // Only act once the relevant pane is visible after React commits navigation.
    if (!visible) return
    if (pendingNavigation.current === "detail" && (!compact || showDetail)) {
      if (bounded) {
        detailPane.current?.scrollTo({ top: 0 })
        bomViewport.current?.scrollTo({ top: 0 })
      } else if (compact) window.scrollTo({ top: 0 })
      pendingNavigation.current = null
    } else if (
      pendingNavigation.current === "list" &&
      (!compact || !showDetail)
    ) {
      if (compact && bounded)
        listViewport.current?.scrollTo({ top: listViewportPosition.current })
      else if (compact) window.scrollTo({ top: listPosition.current })
      pendingNavigation.current = null
    }
    if (pendingAdded.current && (!compact || !showDetail)) {
      const viewport = listViewport.current
      const row = Array.from(
        viewport?.querySelectorAll<HTMLElement>("[data-recipe-id]") ?? [],
      ).find((element) => element.dataset.recipeId === pendingAdded.current)
      if (row?.getClientRects().length) {
        const rect = row.getBoundingClientRect()
        if (viewport && viewport.scrollHeight > viewport.clientHeight) {
          const bounds = viewport.getBoundingClientRect()
          if (rect.bottom > bounds.bottom)
            viewport.scrollTop += rect.bottom - bounds.bottom
          else if (rect.top < bounds.top)
            viewport.scrollTop += rect.top - bounds.top
        } else if (rect.top < 0 || rect.bottom > window.innerHeight) {
          row.scrollIntoView({ block: "nearest" })
        }
        pendingAdded.current = null
      }
    }
  }, [state, selectedId, compact, bounded, visible, showDetail, requestId])

  return {
    showDetail,
    openDetail,
    returnToList,
    listPane,
    detailPane,
    listViewport,
    bomViewport,
  }
}
