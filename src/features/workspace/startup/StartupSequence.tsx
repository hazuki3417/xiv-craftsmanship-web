"use client"

import { Center, VisuallyHidden } from "@mantine/core"
import type { ReactNode } from "react"
import type { WorkspaceStatus } from "../usePlanningWorkspace"
import styles from "./startupSequence.module.css"
import { STARTUP_REVEAL_MS, useStartupPhase } from "./useStartupPhase"

const revealTiming = { animationDuration: `${STARTUP_REVEAL_MS}ms` }

export function StartupSplash({
  animated = true,
  exiting = false,
}: {
  readonly animated?: boolean
  readonly exiting?: boolean
}) {
  const className = [
    styles.splash,
    animated ? styles.animated : undefined,
    exiting ? styles.exiting : undefined,
  ]
    .filter(Boolean)
    .join(" ")

  return (
    <Center
      className={className}
      style={exiting ? revealTiming : undefined}
      role="status"
      aria-label="アプリケーションを読み込んでいます"
    >
      <VisuallyHidden>アプリケーションを読み込んでいます</VisuallyHidden>
      <div className={styles.brand} aria-hidden="true">
        <svg
          className={styles.symbol}
          viewBox="0 0 80 80"
          fill="none"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M40 3 77 40 40 77 3 40Z" stroke="#b69a65" strokeWidth=".7" />
          <path
            d="M40 10 70 40 40 70 10 40Z"
            stroke="#b69a65"
            strokeOpacity=".35"
          />
          <path d="M16 40H64" stroke="#b69a65" strokeOpacity=".4" />
          <path
            d="m23 26 13 28m0-28L23 54m18-28v28m6-28 7 28 7-28"
            stroke="#e8d5ad"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <div className={styles.wordmark}>XIV</div>
        <div className={styles.subtitle}>CRAFTSMANSHIP</div>
        <div className={styles.indicator} />
      </div>
    </Center>
  )
}

export function StartupSequence({
  status,
  children,
}: {
  readonly status: WorkspaceStatus
  readonly children: ReactNode
}) {
  const phase = useStartupPhase(status)
  const revealing = phase === "revealing"

  return (
    <>
      {phase !== "intro" && (
        <div
          className={revealing ? styles.contentEntering : undefined}
          style={revealing ? revealTiming : undefined}
          inert={revealing}
        >
          {children}
        </div>
      )}
      {phase !== "complete" && <StartupSplash exiting={revealing} />}
    </>
  )
}
