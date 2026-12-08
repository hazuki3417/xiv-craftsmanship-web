import { NextResponse } from "next/server";
import { getCraft } from "@/openapi/client";
import type { ApiRequestOptions } from "@/infrastructure/api/fetchClient";

export async function GET(request: Request) {
  const name = new URL(request.url).searchParams.get("name")?.trim();
  if (!name) return NextResponse.json({ error: "Name is required" }, { status: 400 });
  const baseUrl = process.env.API_URL;
  if (!baseUrl) return NextResponse.json({ error: "Recipe API is not configured" }, { status: 503 });
  try {
    const options: ApiRequestOptions = {
      baseUrl,
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(10000)]),
    };
    const response = await getCraft({ name }, options);
    if (response.status !== 200) return NextResponse.json({ error: "Craft API request failed" }, { status: 502 });
    return NextResponse.json(response.data);
  } catch {
    return NextResponse.json({ error: "Craft API is unavailable" }, { status: 502 });
  }
}
