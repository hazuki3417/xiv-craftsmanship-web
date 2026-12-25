// @vitest-environment jsdom

import { act, StrictMode } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { WorkspaceStatus } from "../usePlanningWorkspace"
import {
  STARTUP_HOLD_MS,
  STARTUP_REVEAL_MS,
  useStartupPhase,
} from "./useStartupPhase"

function Probe({ status }: { readonly status: WorkspaceStatus }) {
  return <output>{useStartupPhase(status)}</output>
}

describe("useStartupPhase", () => {
  let container: HTMLDivElement
  let root: Root
  let preference: EventTarget & { matches: boolean }

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] })
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
    preference = Object.assign(new EventTarget(), { matches: false })
    vi.stubGlobal("matchMedia", () => preference)
    container = document.createElement("div")
    root = createRoot(container)
    document.body.append(container)
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
    vi.clearAllTimers()
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  async function render(status: WorkspaceStatus) {
    await act(async () => {
      root.render(
        <StrictMode>
          <Probe status={status} />
        </StrictMode>,
      )
    })
  }

  async function advance(ms: number) {
    await act(async () => {
      vi.advanceTimersByTime(ms)
    })
  }

  it("高速復元・保存データなしでも演出時間を確保する", async () => {
    await render("restoring")
    await advance(100)
    await render("ready")
    await advance(STARTUP_HOLD_MS - 101)
    expect(container.textContent).toBe("intro")
    await advance(1)
    expect(container.textContent).toBe("revealing")
    await advance(STARTUP_REVEAL_MS - 1)
    expect(container.textContent).toBe("revealing")
    await advance(1)
    expect(container.textContent).toBe("complete")
  })

  it("演出時間を超えても復元が終了するまで画面を表示しない", async () => {
    await render("restoring")
    await advance(STARTUP_HOLD_MS * 2)
    expect(container.textContent).toBe("intro")
    await render("ready")
    expect(container.textContent).toBe("revealing")
    await advance(STARTUP_REVEAL_MS)
    expect(container.textContent).toBe("complete")
  })

  it("復元失敗時は待機を解除し、再試行時も起動演出を再生しない", async () => {
    await render("restoring")
    await render("blocked")
    expect(container.textContent).toBe("complete")
    await render("restoring")
    expect(container.textContent).toBe("complete")
    await render("ready")
    expect(container.textContent).toBe("complete")
  })

  it("動きの軽減設定では復元完了を待つだけで画面を表示する", async () => {
    preference.matches = true
    await render("restoring")
    expect(container.textContent).toBe("intro")
    await render("ready")
    expect(container.textContent).toBe("complete")
  })

  it("演出中に動きの軽減設定が有効になれば演出を終了する", async () => {
    await render("ready")
    await advance(STARTUP_HOLD_MS)
    expect(container.textContent).toBe("revealing")
    await act(async () => {
      preference.matches = true
      preference.dispatchEvent(new Event("change"))
    })
    expect(container.textContent).toBe("complete")
  })
})
