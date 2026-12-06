import { getCloudflareContext } from "@opennextjs/cloudflare";
import cli from "kolamui/package.json" with { type: "json" };
import { handleMcpRequest } from "@/lib/mcp/handler";
import { createRateLimiter, type RateLimitBinding } from "@/lib/mcp/rate-limit";

// The hosted MCP endpoint answers every request fresh; nothing here is prerendered.
export const dynamic = "force-dynamic";

interface McpEnv {
  ASSETS?: { fetch(request: Request): Promise<Response> };
  MCP_RATE_LIMITER?: RateLimitBinding;
}

function cloudflareEnv(): McpEnv {
  try {
    return getCloudflareContext().env as McpEnv;
  } catch {
    // Outside the Worker (next dev): no bindings.
    return {};
  }
}

// One limiter per Worker instance, so its windows outlive single requests.
let limiter: ReturnType<typeof createRateLimiter> | undefined;

async function handle(request: Request): Promise<Response> {
  const env = cloudflareEnv();
  limiter ??= createRateLimiter({ binding: env.MCP_RATE_LIMITER });
  const origin = new URL(request.url).origin;
  const assets = env.ASSETS;
  // The public registry is part of this site's static files, so it is read without a network trip.
  const fetchRegistry: typeof fetch = assets
    ? (input, init) => assets.fetch(new Request(input, init))
    : fetch;
  return handleMcpRequest(request, {
    registry: { baseUrl: `${origin}/r`, headers: { Accept: "application/json" } },
    fetch: fetchRegistry,
    limiter,
    version: cli.version,
  });
}

export const POST = handle;
export const OPTIONS = handle;
export const GET = handle;
export const DELETE = handle;
