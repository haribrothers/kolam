/** What a browser is told about a page: keep it, but ask for a newer one before each use. */
export const pageCacheControl = "public, max-age=0, must-revalidate";

/**
 * Makes browsers ask before they use a stored page. Next.js lets prebuilt pages be served stale
 * for a month while a new copy loads. After a deploy a returning reader would then get a page whose
 * scripts are gone, and it would only work on the next visit. Any other response is left as it is.
 */
export function withFreshPage(response: Response): Response {
  if (!response.headers.get("Cache-Control")?.includes("stale-while-revalidate")) return response;
  const result = new Response(response.body, response);
  result.headers.set("Cache-Control", pageCacheControl);
  return result;
}
