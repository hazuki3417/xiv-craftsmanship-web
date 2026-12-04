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
    return NextResponse.json(await response.json());
  } catch {
    return NextResponse.json({ error: "Craft API is unavailable" }, { status: 502 });
  }
}
