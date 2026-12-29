import { type APIRequestContext, expect, test } from "./support/test";

const headers = {
  "Content-Type": "application/json",
  Accept: "application/json, text/event-stream",
};

/** An address of its own for each test, so one test's calls never count against another's. */
const address = () =>
  `198.51.100.${Math.floor(Math.random() * 250) + 1}-${Date.now()}-${Math.random()}`;

async function rpc(
  request: APIRequestContext,
  method: string,
  params?: unknown,
  extra: Record<string, string> = {},
) {
  const response = await request.post("/mcp", {
    headers: { ...headers, "CF-Connecting-IP": address(), ...extra },
    data: { jsonrpc: "2.0", id: 1, method, ...(params ? { params } : {}) },
  });
  return { response, body: await response.json() };
}

test.describe("US-CLI-49 Connect an agent to the hosted MCP endpoint", () => {
  test("answers the MCP handshake over Streamable HTTP", async ({ request }) => {
    const { response, body } = await rpc(request, "initialize", {
      protocolVersion: "2025-06-18",
      capabilities: {},
      clientInfo: { name: "e2e", version: "1.0.0" },
    });
    expect(response.status()).toBe(200);
    expect(body.result.serverInfo.name).toBe("kolam");
    expect(body.result.capabilities.tools).toBeDefined();
    expect(response.headers()["cache-control"]).toBe("no-store");
  });

  test("offers exactly kolam_search and kolam_get_item, both read-only, with or without a token", async ({
    request,
  }) => {
    const callers: Record<string, string>[] = [{}, { Authorization: "Bearer not-a-real-token" }];
    for (const extra of callers) {
      const { body } = await rpc(request, "tools/list", undefined, extra);
      const tools = body.result.tools as { name: string; annotations: { readOnlyHint: boolean } }[];
      expect(tools.map((tool) => tool.name)).toEqual(["kolam_search", "kolam_get_item"]);
      for (const tool of tools) expect(tool.annotations.readOnlyHint).toBe(true);
    }
  });

  test("searches the public registry exactly as /r/index.json serves it", async ({ request }) => {
    const index = await (await request.get("/r/index.json")).json();
    const names = (index.items as { name: string }[]).map((item) => item.name);
    const { body } = await rpc(request, "tools/call", {
      name: "kolam_search",
      arguments: { query: "button" },
    });
    expect(body.result.isError).toBeFalsy();
    const found = body.result.structuredContent as { items: { name: string }[]; total: number };
    expect(found.items.length).toBeGreaterThan(0);
    // The best matches come first, and the total counts the rest.
    expect(found.total).toBeGreaterThanOrEqual(found.items.length);
    // Nothing outside the public index is ever returned, the staging registry included.
    for (const item of found.items) expect(names).toContain(item.name);
  });

  test("answers an item the public registry doesn't have with E_NOT_FOUND", async ({ request }) => {
    for (const name of ["no-such-item", "@acme/data-card"]) {
      const { response, body } = await rpc(request, "tools/call", {
        name: "kolam_get_item",
        arguments: { name },
      });
      expect(response.status()).toBe(200);
      expect(body.result.isError).toBe(true);
      expect(body.result.structuredContent.error.code).toBe("E_NOT_FOUND");
    }
  });

  test("refuses tools that only run locally", async ({ request }) => {
    for (const name of ["kolam_diff", "kolam_audit", "kolam_add", "kolam_apply_theme"]) {
      const { body } = await rpc(request, "tools/call", { name, arguments: {} });
      expect(body.error ?? body.result.isError).toBeTruthy();
    }
  });

  test("answers other methods and bad bodies with errors", async ({ request }) => {
    const get = await request.get("/mcp");
    expect(get.status()).toBe(405);
    expect(get.headers().allow).toBe("POST, OPTIONS");

    const bad = await request.post("/mcp", {
      headers: { ...headers, "CF-Connecting-IP": address() },
      data: "not json",
    });
    expect(bad.status()).toBe(400);
    expect((await bad.json()).error.code).toBe(-32700);

    const preflight = await request.fetch("/mcp", { method: "OPTIONS" });
    expect(preflight.status()).toBe(204);
    expect(preflight.headers()["access-control-allow-origin"]).toBe("*");
  });

  test("limits one address to 60 calls a minute", async ({ request }) => {
    const ip = address();
    const call = () =>
      request.post("/mcp", {
        headers: { ...headers, "CF-Connecting-IP": ip },
        data: {
          jsonrpc: "2.0",
          id: 7,
          method: "tools/call",
          params: { name: "kolam_search", arguments: { query: "button" } },
        },
      });
    for (let i = 0; i < 60; i++) expect((await call()).status()).toBe(200);
    const limited = await call();
    const body = await limited.json();
    expect(body.result.isError).toBe(true);
    expect(body.result.structuredContent.error.code).toBe("E_RATE_LIMITED");
    expect(body.result.structuredContent.error.message).toMatch(
      /^Too many requests\. Try again in \d+ seconds\.$/,
    );
    expect(Number(limited.headers()["retry-after"])).toBeGreaterThan(0);
    // Another address is still served.
    expect((await rpc(request, "tools/list")).response.status()).toBe(200);
  });

  test("the docs page gives the endpoint and says it is read-only", async ({ page }) => {
    await page.goto("/docs/ai-mcp");
    await expect(page.getByRole("heading", { level: 2, name: "Hosted endpoint" })).toBeVisible();
    await expect(page.locator("main")).toContainText("https://kolamui.com/mcp");
    await expect(page.locator("main")).toContainText(
      "It offers kolam_search and kolam_get_item, both read-only",
    );
  });
});
