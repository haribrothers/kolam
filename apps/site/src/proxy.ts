import { type NextRequest, NextResponse } from "next/server";

/**
 * The staging registry is password protected: every request to /r-staging needs
 * `Authorization: Bearer <KOLAM_REGISTRY_TOKEN>`. With no token configured it stays closed.
 */
export function proxy(request: NextRequest) {
  const expected = process.env.KOLAM_REGISTRY_TOKEN;
  const header = request.headers.get("authorization") ?? "";
  const given = header.startsWith("Bearer ") ? header.slice("Bearer ".length) : "";
  if (!expected || !given) {
    return json(401, "E_UNAUTHENTICATED", "Set KOLAM_REGISTRY_TOKEN to use the staging registry.");
  }
  if (!sameToken(given, expected)) {
    return json(403, "E_FORBIDDEN", "This token can't read the staging registry.");
  }
  const response = NextResponse.next();
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: ["/r-staging", "/r-staging/:path*"],
};

function json(status: number, code: string, message: string) {
  return NextResponse.json(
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
