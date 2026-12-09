"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import type { Recipe } from "@/domain/bom/model"
import { calculatePlan, type CalculatedPlan } from "@/domain/bom/calculate"
import type { PlanningAction } from "@/application/planning/reducer"
import { dispatchAndPersist } from "@/application/planning/session"
import { restorePlanningSession } from "@/application/persistence/restore"
import { emptyPlanningState, type PlanningState } from "@/domain/planning/model"
import {
  PLANNING_STORAGE_KEY,
  writePlanningSnapshot,
} from "@/infrastructure/storage/browserPlanningStore"
import type { CraftCandidate } from "@/infrastructure/api/searchCrafts"
import { loadRecipe } from "@/infrastructure/api/recipeGateway"
import { nextCraftingResetNotice } from "./craftingProjection"
import { nextProcurementResetNotice } from "./procurementProjection"

export type WorkspaceStatus = "restoring" | "ready" | "blocked"
export type DetailRequest = {
  readonly candidate: CraftCandidate
  readonly status: "loading" | "fetchError" | "calculationError"
}
export interface PlanningWorkspace {
  readonly detailRequest?: DetailRequest | null
  readonly state: PlanningState
  readonly status: WorkspaceStatus
  readonly error: string | null
  readonly recipes: Readonly<Record<string, Recipe>>
  readonly plans: readonly CalculatedPlan[]
  readonly previewPlan: CalculatedPlan | null
  readonly calculationError: string | null
  readonly procurementResetNotice?: boolean
  readonly craftingResetNotice?: boolean
  readonly dispatch: (action: PlanningAction) => boolean
  readonly searchRecipe: (
    recipeId: string,
    candidate?: CraftCandidate,
  ) => Promise<void>
  readonly retryRestore: () => void
}

/**
 * The mutable ref is a synchronous single-writer session owner.
 * Never save while restoring/blocked; never replace invalid stored snapshots.
 */
export const usePlanningWorkspace = (): PlanningWorkspace => {
  const [state, setState] = useState<PlanningState>(emptyPlanningState)
  const [status, setStatus] = useState<WorkspaceStatus>("restoring")
  const [error, setError] = useState<string | null>(null)
  const [recipes, setRecipes] = useState<Readonly<Record<string, Recipe>>>({})
  const [retryKey, setRetryKey] = useState(0)
  const [procurementResetNotice, setProcurementResetNotice] = useState(false)
  const [craftingResetNotice, setCraftingResetNotice] = useState(false)
  const [detailRequest, setDetailRequest] = useState<DetailRequest | null>(null)
  const stateRef = useRef(state)
  const recipesRef = useRef<Readonly<Record<string, Recipe>>>({})
  const statusRef = useRef<WorkspaceStatus>("restoring")
  const requestRef = useRef(0)
  const restoreGeneration = useRef(0)

  const installRecipes = useCallback(
    (items: Readonly<Record<string, Recipe>>) => {
      recipesRef.current = items
      setRecipes(items)
    },
    [],
  )

  useEffect(() => {
    // Explicitly rerun restoration when the user requests another attempt.
    void retryKey
    let cancelled = false
    const generation = ++restoreGeneration.current
    statusRef.current = "restoring"
    setStatus("restoring")
    setError(null)
    void (async () => {
      let raw: string | null
      try {
        raw = window.localStorage.getItem(PLANNING_STORAGE_KEY)
      } catch {
        if (!cancelled) {
          statusRef.current = "blocked"
          setStatus("blocked")
          setError("ブラウザの保存データを読み取れません。")
        }
        return
      }
      const fetched: Record<string, Recipe> = {}
      const load = async (id: string): Promise<Recipe | null> => {
        if (fetched[id]) return fetched[id]
        const item = await loadRecipe(id)
        if (item) fetched[id] = item
        return item
      }
      const result = await restorePlanningSession(raw, load)
      if (cancelled || restoreGeneration.current !== generation) return
      if (result.status !== "ready") {
        statusRef.current = "blocked"
        setStatus("blocked")
        setError(
          result.status === "invalid"
            ? "保存データの形式を確認できません。既存データは保持しています。"
            : "保存した製作計画を復元できません。API接続を確認して再試行してください。",
        )
        return
      }
      // When data has been confirmed irrecoverable, persist only after successful full restoration.
      if (result.shouldPersist) {
        try {
          writePlanningSnapshot(window.localStorage, result.state)
        } catch {
          statusRef.current = "blocked"
          setStatus("blocked")
          setError("復元結果を保存できません。元の保存内容を保持しています。")
          return
        }
      }
      stateRef.current = result.state
      setState(result.state)
      setProcurementResetNotice(false)
      setCraftingResetNotice(false)
      installRecipes(fetched)
      statusRef.current = "ready"
      setStatus("ready")
    })().catch(() => {
      if (cancelled) return
      statusRef.current = "blocked"
      setStatus("blocked")
      setError("復元中にエラーが発生しました。保存データは変更していません。")
    })
    return () => {
      cancelled = true
    }
  }, [retryKey, installRecipes])

  const dispatch = useCallback((action: PlanningAction) => {
    if (statusRef.current !== "ready") return false
    const current = stateRef.current
    let next: PlanningState
    try {
      next = dispatchAndPersist(current, action, (value) =>
        writePlanningSnapshot(window.localStorage, value),
      )
    } catch {
      setError(
        "変更を保存できませんでした。ブラウザの保存設定を確認してください。",
      )
      return false
    }
    if (
      action.type === "clearRegistered" ||
      action.type === "removeRegistered" ||
      action.type === "selectRegistered"
    ) {
      requestRef.current++
      setDetailRequest(null)
    }
    if (current === next) return true
    stateRef.current = next
    setState(next)
    setProcurementResetNotice((previous) =>
      nextProcurementResetNotice(current, next, previous),
    )
    setCraftingResetNotice((previous) =>
      nextCraftingResetNotice(current, next, previous),
    )
    setError(null)
    return true
  }, [])

  const searchRecipe = useCallback(
    async (id: string, candidate?: CraftCandidate) => {
      if (
        statusRef.current !== "ready" ||
        stateRef.current.registered.some((product) => product.recipeId === id)
      )
        return
      const sequence = ++requestRef.current
      const target = candidate ?? {
        recipeId: id,
        name: "アイテム名未取得",
        job: "ジョブ未取得",
        craftLevel: 0,
      }
      setDetailRequest({ candidate: target, status: "loading" })
      setError(null)
      let result: Recipe | null
      try {
        result = await loadRecipe(id)
      } catch {
        if (sequence === requestRef.current)
          setDetailRequest({ candidate: target, status: "fetchError" })
        return
      }
      if (sequence !== requestRef.current || statusRef.current !== "ready")
        return
      if (!result || result.recipeId !== id) {
        setDetailRequest({ candidate: target, status: "fetchError" })
        return
      }
      try {
        calculatePlan({ recipe: result, requiredQuantity: 1 })
      } catch {
        setDetailRequest({ candidate: target, status: "calculationError" })
        return
      }
      if (
        stateRef.current.registered.some((product) => product.recipeId === id)
      ) {
        setDetailRequest(null)
        return
      }
      const displayRecipe = {
        ...result,
        itemName: result.itemName ?? candidate?.name,
        craftLevel: result.craftLevel ?? candidate?.craftLevel,
      }
      installRecipes({ ...recipesRef.current, [id]: displayRecipe })
      const committed = dispatch({
        type: "openPreview",
        product: { recipeId: id, quantity: 1, selectedRecipeIds: {} },
      })
      setDetailRequest(
        committed ? null : { candidate: target, status: "fetchError" },
      )
    },
    [dispatch, installRecipes],
  )

  const plans: CalculatedPlan[] = []
  let calculationError: string | null = null
  if (status === "ready") {
    try {
      for (const product of state.registered) {
        const recipe = recipes[product.recipeId]
        if (!recipe) throw new Error("Missing registered recipe data")
        plans.push(
          calculatePlan({
            recipe,
            requiredQuantity: product.quantity,
            selectedRecipeIds: product.selectedRecipeIds,
          }),
        )
      }
    } catch {
      calculationError =
        "登録済み製作計画のBOMを計算できません。必要素材は表示しません。"
    }
  }
  let previewPlan: CalculatedPlan | null = null
  if (status === "ready" && state.editor.mode === "preview") {
    const product = state.editor.product
    const recipe = recipes[product.recipeId]
    if (recipe) {
      try {
        previewPlan = calculatePlan({
          recipe,
          requiredQuantity: product.quantity,
          selectedRecipeIds: product.selectedRecipeIds,
        })
      } catch {
        calculationError = "プレビューのレシピ選択を計算できません。"
      }
    }
  }
  return {
    state,
    detailRequest,
    status,
    error: error ?? calculationError,
    recipes,
    plans: plans.length === state.registered.length ? plans : [],
    procurementResetNotice,
    craftingResetNotice,
    previewPlan,
    calculationError,
    dispatch,
    searchRecipe,
    retryRestore: () => setRetryKey((n) => n + 1),
  }
}
