import { afterEach, describe, expect, it, vi } from "vitest"
import { GET } from "./route"

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe("same-origin API proxy", () => {
  it("forwards the original query to the runtime upstream without caching or rewriting JSON", async () => {
    vi.stubEnv("API_URL", "http://api:8080/")
    const data = { items: [], hasMore: false }
    const fetcher = vi.fn(async () => Response.json(data))
    vi.stubGlobal("fetch", fetcher)
    const response = await GET(
      new Request("http://web/api/craft?name=%E9%89%84"),
    )
    expect(response.status).toBe(200)
    expect(response.headers.get("cache-control")).toBe("no-store")
    expect(await response.json()).toEqual(data)
    expect(fetcher).toHaveBeenCalledWith(
      "http://api:8080/craft?name=%E9%89%84",
      expect.objectContaining({
        cache: "no-store",
        redirect: "error",
        signal: expect.any(AbortSignal),
      }),
    )
  })

  it("preserves a confirmed missing recipe, and maps upstream failures to 502", async () => {
    vi.stubEnv("API_URL", "http://api:8080")
    const fetcher = vi.fn(async () =>
      Response.json({ error: "missing" }, { status: 404 }),
    )
    vi.stubGlobal("fetch", fetcher)
    expect(
      (await GET(new Request("http://web/api/recipe/missing"))).status,
    ).toBe(404)
    expect(fetcher).toHaveBeenCalledWith(
      "http://api:8080/recipe/missing",
      expect.anything(),
    )
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: 500 })),
    )
    expect(
      (await GET(new Request("http://web/api/recipe/missing"))).status,
    ).toBe(502)
  })

  it("rejects unknown paths and empty searches before contacting upstream", async () => {
    vi.stubEnv("API_URL", "")
    const fetcher = vi.fn()
    vi.stubGlobal("fetch", fetcher)
    expect((await GET(new Request("http://web/api/health"))).status).toBe(404)
    expect(
      (await GET(new Request("http://web/api/crafts?name=iron"))).status,
    ).toBe(404)
    expect(
      (await GET(new Request("http://web/api/recipes/missing"))).status,
    ).toBe(404)
    expect((await GET(new Request("http://web/api/craft?name="))).status).toBe(
      400,
    )
    expect(
      (await GET(new Request("http://web/api/craft?name=iron"))).status,
    ).toBe(503)
    expect(fetcher).not.toHaveBeenCalled()
  })
})
