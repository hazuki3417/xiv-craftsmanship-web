import { NextResponse } from "next/server";
import { getRecipe } from "@/openapi/client";
import type { ApiRequestOptions } from "@/infrastructure/api/fetchClient";

/** Server-only adapter for the OpenAPI recipe contract. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ recipeId: string }> },
) {
  const baseUrl = process.env.API_URL;
  if (!baseUrl) return NextResponse.json({ error: "Recipe API is not configured" }, { status: 503 });
  const { recipeId } = await params;
  try {
    const options: ApiRequestOptions = {
      baseUrl,
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(10000)]),
    };
    const response = await getRecipe(encodeURIComponent(recipeId), options);
    if (response.status === 404) return NextResponse.json({ error: "Recipe not found" }, { status: 404 });
    if (response.status !== 200) return NextResponse.json({ error: "Recipe API request failed" }, { status: 502 });
    return NextResponse.json(response.data);
  } catch {
    return NextResponse.json({ error: "Recipe API is unavailable" }, { status: 502 });
  }
}
