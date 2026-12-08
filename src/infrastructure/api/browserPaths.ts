/** Preserve the existing same-origin public paths while using the upstream
 * OpenAPI contract. Only the proxy boundary translates the path prefix. */
export const browserApiPath = (path: string): string => {
  if (path === "/craft" || path.startsWith("/craft?")) return `/api/crafts${path.slice(6)}`;
  if (path.startsWith("/recipe/")) return `/api/recipes/${path.slice(8)}`;
  throw new Error("Unsupported API path");
};
