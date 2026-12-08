import { NextResponse } from "next/server";

/** Same-origin, read-only proxy. Only public REST endpoints are exposed. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const path = url.pathname;
  // Preserve the browser-facing paths; the upstream paths follow OpenAPI.
  const upstreamPath = path === "/api/crafts"
    ? "/craft"
    : /^\/api\/recipes\/[^/]+$/.test(path)
      ? `/recipe/${path.slice("/api/recipes/".length)}`
      : null;
  if (!upstreamPath) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (path === "/api/crafts" && !url.searchParams.get("name")?.trim()) {
    return NextResponse.json({ error: "Name is required" }, { status: 400 });
  }
  const baseUrl = process.env.API_URL;
  if (!baseUrl) return NextResponse.json({ error: "Recipe API is not configured" }, { status: 503 });
  try {
    const response = await fetch(`${baseUrl.replace(/\/$/, "")}${upstreamPath}${url.search}`, {
      cache: "no-store",
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(10000)]),
      redirect: "error",
    });
    if (!response.ok && response.status !== 404) {
      return NextResponse.json({ error: "API request failed" }, { status: 502 });
    }
    const headers = new Headers({ "Cache-Control": "no-store" });
    const contentType = response.headers.get("content-type");
    if (contentType) headers.set("content-type", contentType);
    return new Response(response.body, { status: response.status, headers });
  } catch {
    return NextResponse.json({ error: "API is unavailable" }, { status: 502 });
  }
}
