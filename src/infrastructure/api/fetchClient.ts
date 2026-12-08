/** Shared transport for the generated OpenAPI client. The browser uses the
 * same-origin proxy; server callers supply their upstream base URL explicitly. */
export type ApiRequestOptions = RequestInit & { baseUrl?: string };

export async function apiFetch<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { baseUrl = "/api", ...request } = options;
  const response = await fetch(`${baseUrl.replace(/\/$/, "")}${path}`, {
    ...request,
    cache: "no-store",
  });
  // Preserve HTTP status even when an error response has no valid JSON body.
  // Successful responses must contain JSON and are validated by the gateway.
  const data: unknown = response.ok
    ? await response.json()
    : await response.json().catch(() => undefined);
  return { data, status: response.status, headers: response.headers } as T;
}
