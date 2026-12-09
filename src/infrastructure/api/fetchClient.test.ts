import { afterEach, describe, expect, it, vi } from "vitest"
import { getCraft, getRecipe } from "@/openapi/client"
import { searchCrafts } from "./searchCrafts"

afterEach(() => vi.unstubAllGlobals())

describe("generated Fetch client", () => {
  it("uses the same-origin search path, preserves the query and abort signal, and disables caching", async () => {
    const fetcher = vi.fn(async () =>
      Response.json({ items: [], hasMore: false }),
    )
    vi.stubGlobal("fetch", fetcher)
    const signal = new AbortController().signal
    await expect(searchCrafts("鉄 & 木", signal)).resolves.toEqual({
      items: [],
      hasMore: false,
    })
    const [path, options] = fetcher.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ]
    const url = new URL(path, "http://localhost")
    expect(url.pathname).toBe("/api/craft")
    expect(url.searchParams.get("name")).toBe("鉄 & 木")
    expect(options).toMatchObject({ method: "GET", cache: "no-store", signal })
  })

  it("preserves errors even if the response body is not JSON", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("Unavailable", { status: 502 })),
    )
    await expect(getCraft({ name: "鉄" })).resolves.toMatchObject({
      status: 502,
    })
    await expect(getRecipe("missing")).resolves.toMatchObject({ status: 502 })
  })

  it("rejects malformed successful responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("not JSON", { status: 200 })),
    )
    await expect(
      searchCrafts("鉄", new AbortController().signal),
    ).rejects.toThrow()
  })
})
