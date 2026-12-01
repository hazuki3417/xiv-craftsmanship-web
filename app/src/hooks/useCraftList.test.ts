// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it } from "vitest"
import { defaultRecipeContext } from "@/app/_component/Recipe/Recipe.context"
import { useCraftList } from "./useCraftList"

describe("useCraftList", () => {
  let element: HTMLDivElement
  let root: ReturnType<typeof createRoot>
  let current: ReturnType<typeof useCraftList>

  const HookHarness = () => {
    current = useCraftList()
    return null
  }

  beforeEach(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
    element = document.createElement("div")
    document.body.appendChild(element)
    root = createRoot(element)
    act(() => root.render(createElement(HookHarness)))
  })

  afterEach(() => {
    act(() => root.unmount())
    element.remove()
  })

  it("provides duplicate-safe list operations and derives materials from updates", () => {
    act(() => current.add("recipe-A", () => defaultRecipeContext))
    expect(current.recipes).toHaveLength(1)

    act(() => current.add("recipe-A", () => ({
      ...defaultRecipeContext,
      quantity: { count: 999 },
    })))
    expect(current.recipes).toHaveLength(1)
    expect(current.fetch("recipe-A").quantity.count).toBe(1)

    act(() => current.dispatch("recipe-A", (value) => ({
      ...value,
      quantity: { count: 4 },
    })))
    expect(current.fetch("recipe-A").quantity.count).toBe(4)
    expect(current.aggregate()).toEqual([])

    act(() => current.remove("recipe-A"))
    expect(current.recipes).toEqual([])
    expect(() => current.fetch("recipe-A")).toThrow("recipe not found")
  })

  it("clears all registrations using the hook command", () => {
    act(() => current.add("recipe-A", () => defaultRecipeContext))
    act(() => current.add("recipe-B", () => defaultRecipeContext))
    expect(current.recipes).toHaveLength(2)
    act(() => current.clear())
    expect(current.recipes).toEqual([])
  })
})
