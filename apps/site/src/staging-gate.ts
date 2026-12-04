/**
 * The staging registry is password protected: every request under /r-staging needs
 * `Authorization: Bearer <KOLAM_REGISTRY_TOKEN>`. With no token configured it stays closed.
 * Runs in the Worker in front of the site, before any file is served.
 */

export const stagingRegistryPath = "/r-staging";

export function isStagingRegistryPath(pathname: string): boolean {
  return pathname === stagingRegistryPath || pathname.startsWith(`${stagingRegistryPath}/`);
}

/** Returns the refusal for a request without the right token, or `null` when it may pass. */
export function refuseWithoutToken(
  request: Request,
  expected: string | undefined,
): Response | null {
  const header = request.headers.get("authorization") ?? "";
  const given = header.startsWith("Bearer ") ? header.slice("Bearer ".length) : "";
  if (!expected || !given) {
    return refusal(
      401,
      "E_UNAUTHENTICATED",
      "Set KOLAM_REGISTRY_TOKEN to use the staging registry.",
    );
  }
  if (!sameToken(given, expected)) {
    return refusal(403, "E_FORBIDDEN", "This token can't read the staging registry.");
  }
  return null;
}

/** Staging files are never stored by shared caches. */
export function privateResponse(response: Response): Response {
  const result = new Response(response.body, response);
  result.headers.set("Cache-Control", "private, no-store");
  return result;
}

function refusal(status: number, code: string, message: string): Response {
  return Response.json(
    { error: { code, message } },
    { status, headers: { "Cache-Control": "no-store", "WWW-Authenticate": "Bearer" } },
  );
}

/** Compares in constant time, so response timing doesn't reveal the token. */
function sameToken(given: string, expected: string): boolean {
  const a = new TextEncoder().encode(given);
  const b = new TextEncoder().encode(expected);
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diff === 0;
}
