import { browserApiPath } from "./browserPaths"

/** Transport for the generated client; requests stay on the Web origin. */
export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(browserApiPath(path), {
    ...options,
    cache: "no-store",
  })
  const data: unknown = response.ok
    ? await response.json()
    : await response.json().catch(() => undefined)
  return { data, status: response.status, headers: response.headers } as T
}
