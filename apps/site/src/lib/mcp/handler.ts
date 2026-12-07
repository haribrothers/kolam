import { KolamError, type RegistryConfig } from "@kolamui/registry";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { createHostedServer, failure } from "./hosted-server";
import { clientAddress, type RateLimiter } from "./rate-limit";

export interface McpHandlerOptions {
  registry: RegistryConfig;
  fetch: typeof fetch;
  limiter: RateLimiter;
  version: string;
}

// Any site may call the endpoint from a browser: it is public, read-only and uses no cookies.
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Authorization, Mcp-Protocol-Version",
  "Access-Control-Max-Age": "86400",
};

function withHeaders(response: Response, headers: Record<string, string>): Response {
  const result = new Response(response.body, response);
  for (const [key, value] of Object.entries(headers)) result.headers.set(key, value);
  result.headers.set("Cache-Control", "no-store");
  return result;
}

type JsonRpcMessage = { jsonrpc?: string; id?: string | number | null; method?: string };

function rateLimited(body: unknown, retryAfterSeconds: number): Response {
  const error = new KolamError(
    "E_RATE_LIMITED",
    `Too many requests. Try again in ${retryAfterSeconds} seconds.`,
  );
  const message = (Array.isArray(body) ? undefined : body) as JsonRpcMessage | undefined;
  const headers = { ...cors, "Retry-After": String(retryAfterSeconds) };
  // A tool call gets the same error result as any failed call, so agents read the code.
  if (message?.method === "tools/call" && message.id !== undefined) {
    return withHeaders(
      Response.json({ jsonrpc: "2.0", id: message.id, result: failure(error) }),
      headers,
    );
  }
  return withHeaders(
    Response.json(
      {
        jsonrpc: "2.0",
        id: message?.id ?? null,
        error: {
          code: -32000,
          message: error.message,
          data: { error: { code: error.code, message: error.message } },
        },
      },
      { status: 429 },
    ),
    headers,
  );
}

/**
 * The hosted MCP endpoint over Streamable HTTP, stateless: each POST gets its own server and
 * answers with JSON. Anonymous callers are limited per IP. A bearer token is ignored for now, so
 * every caller gets the same two read-only tools.
 */
export async function handleMcpRequest(
  request: Request,
  options: McpHandlerOptions,
): Promise<Response> {
  if (request.method === "OPTIONS") {
    return withHeaders(new Response(null, { status: 204 }), cors);
  }
  if (request.method !== "POST") {
    return withHeaders(
      Response.json(
        {
          jsonrpc: "2.0",
          id: null,
          error: { code: -32000, message: "Send MCP requests with POST." },
        },
        { status: 405 },
      ),
      { ...cors, Allow: "POST, OPTIONS" },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return withHeaders(
      Response.json(
        { jsonrpc: "2.0", id: null, error: { code: -32700, message: "The body isn't JSON." } },
        { status: 400 },
      ),
      cors,
    );
  }

  const decision = await options.limiter.check(clientAddress(request));
  if (!decision.allowed) return rateLimited(body, decision.retryAfterSeconds);

  const server = createHostedServer({
    registry: options.registry,
    fetch: options.fetch,
    version: options.version,
  });
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  await server.connect(transport);
  try {
    const response = await transport.handleRequest(request, { parsedBody: body });
    return withHeaders(response, cors);
  } finally {
    await transport.close();
    await server.close();
  }
}
