import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const name = new URL(request.url).searchParams.get("name")?.trim();
  if (!name) return NextResponse.json({ error: "Name is required" }, { status: 400 });
  const base = process.env.API_URL;
  if (!base) return NextResponse.json({ error: "Recipe API is not configured" }, { status: 503 });
  try {
    const response = await fetch(
      `${base.replace(/\/$/, "")}/craft?${new URLSearchParams({ name })}`,
      { cache: "no-store", signal: AbortSignal.any([request.signal, AbortSignal.timeout(10000)]) },
    );
    if (!response.ok) return NextResponse.json({ error: "Craft API request failed" }, { status: 502 });
    const data: unknown = await response.json();
    // Transitional adapter for the existing array response. The upstream API must
    // ultimately rank all matches before limiting and return explicit hasMore.
    if (Array.isArray(data)) {
      return NextResponse.json({ items: data.slice(0, 50), hasMore: data.length > 50 });
    }
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: "Craft API is unavailable" }, { status: 502 });
  }
}
