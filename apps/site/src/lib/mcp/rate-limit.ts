/** Anonymous calls one IP may make to the hosted MCP endpoint per window. */
export const anonymousLimit = 60;
/** The window the limit counts over. */
export const windowMs = 60_000;

/** The Workers rate limiting binding: one counter per key, shared across the network. */
export interface RateLimitBinding {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

export type RateDecision = { allowed: true } | { allowed: false; retryAfterSeconds: number };

export interface RateLimiter {
  check(key: string): Promise<RateDecision>;
}

/**
 * Counts calls per key in fixed windows. On the Worker the rate limiting binding decides, since it
 * counts across every instance; this instance's own window still says how long to wait. Without
 * the binding (local development, tests) the local count decides.
 */
export function createRateLimiter(
  options: {
    binding?: RateLimitBinding | undefined;
    limit?: number;
    window?: number;
    now?: () => number;
  } = {},
): RateLimiter {
  const limit = options.limit ?? anonymousLimit;
  const window = options.window ?? windowMs;
  const now = options.now ?? Date.now;
  const windows = new Map<string, { start: number; count: number }>();

  return {
    async check(key) {
      const time = now();
      // Expired windows are dropped as the map is used, so it never grows without bound.
      if (windows.size > 10_000) {
        for (const [k, w] of windows) if (time - w.start >= window) windows.delete(k);
      }
      let current = windows.get(key);
      if (!current || time - current.start >= window) {
        current = { start: time, count: 0 };
        windows.set(key, current);
      }
      current.count++;
      const allowed = options.binding
        ? (await options.binding.limit({ key })).success
        : current.count <= limit;
      if (allowed) return { allowed: true };
      const retryAfterSeconds = Math.max(1, Math.ceil((current.start + window - time) / 1000));
      return { allowed: false, retryAfterSeconds };
    },
  };
}

/** The caller's address as Cloudflare reports it. */
export function clientAddress(request: Request): string {
  return (
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}
