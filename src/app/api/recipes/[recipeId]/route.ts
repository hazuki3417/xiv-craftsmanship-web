import { NextResponse } from "next/server";

/** Server-only adapter; the future recipe API must provide classification flags. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ recipeId: string }> },
) {
  const base = process.env.API_URL;
  if (!base) {
    return NextResponse.json({ error: "Recipe API is not configured" }, { status: 503 });
  }
  const { recipeId } = await params;
  try {
    const response = await fetch(
      `${base.endsWith("/") ? base.slice(0, -1) : base}/recipe/${encodeURIComponent(recipeId)}`,
      { cache: "no-store", signal: AbortSignal.timeout(10000) },
    );
    if (response.status === 404) {
      return NextResponse.json({ error: "Recipe not found" }, { status: 404 });
    }
    if (!response.ok) {
      return NextResponse.json({ error: "Recipe API request failed" }, { status: 502 });
    }
    const data: unknown = await response.json();
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: "Recipe API is unavailable" }, { status: 502 });
  }
}
