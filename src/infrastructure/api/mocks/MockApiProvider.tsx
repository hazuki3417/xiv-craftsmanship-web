"use client"

import { useEffect, useState, type ReactNode } from "react"
import { isMockApiEnabled } from "../mockMode"

let startup: Promise<unknown> | undefined
function startMockApi() {
  startup ??= import("#mock-worker").then(({ worker }) =>
    worker.start({ onUnhandledFrame: "bypass" }),
  )
  return startup
}

/** Do not mount Workspace until the worker can intercept its initial restore. */
function MockApiProvider({
  children,
}: {
  readonly children: ReactNode
}) {
  const [ready, setReady] = useState(!isMockApiEnabled)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!isMockApiEnabled) return
    let active = true
    void startMockApi()
      .then(() => {
        if (active) setReady(true)
      })
      .catch(() => {
        if (active) setFailed(true)
      })
    return () => {
      active = false
    }
  }, [])
  if (failed)
    return (
      <p role="alert">
        モックAPIを起動できません。npm run dev:mock で起動し直してください。
      </p>
    )
  if (!ready) return <p role="status">モックAPIを準備しています…</p>
  return children
}

export { MockApiProvider as ApiProvider }
