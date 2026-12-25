"use client"

import { useEffect, useState } from "react"
import type { WorkspaceStatus } from "../usePlanningWorkspace"

export const STARTUP_HOLD_MS = 2800
export const STARTUP_REVEAL_MS = 900

export type StartupPhase = "intro" | "revealing" | "complete"

/** The presentation timer never delays or restarts the restoration itself. */
export function useStartupPhase(status: WorkspaceStatus): StartupPhase {
  const [phase, setPhase] = useState<StartupPhase>("intro")
  const [minimumElapsed, setMinimumElapsed] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)
  const complete = phase === "complete"

  useEffect(() => {
    if (complete) return

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)")
    const syncPreference = () => setReducedMotion(preference.matches)
    syncPreference()
    preference.addEventListener("change", syncPreference)
    const timer = window.setTimeout(
      () => setMinimumElapsed(true),
      STARTUP_HOLD_MS,
    )
    return () => {
      window.clearTimeout(timer)
      preference.removeEventListener("change", syncPreference)
    }
  }, [complete])

  useEffect(() => {
    if (phase === "complete") return
    // A blocked restoration must expose the existing recovery UI immediately.
    if (status === "blocked" || (status === "ready" && reducedMotion)) {
      setPhase("complete")
      return
    }
    if (phase === "intro") {
      if (status === "ready" && minimumElapsed) setPhase("revealing")
      return
    }
    const timer = window.setTimeout(
      () => setPhase("complete"),
      STARTUP_REVEAL_MS,
    )
    return () => window.clearTimeout(timer)
  }, [phase, status, minimumElapsed, reducedMotion])

  return phase
}
