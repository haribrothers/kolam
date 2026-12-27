import { integrity } from "@kolamui/registry";
import { registryIndex, registryItem } from "@kolamui/schema";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { describe, expect, it } from "vitest";
import { handleMcpRequest } from "./handler";
import { createRateLimiter, type RateLimiter } from "./rate-limit";

const base = "https://kolam.test/r";

const docs = `# Data card

## Usage

\`\`\`tsx
<DataCard label="Active members" value={1284} />
\`\`\`

## Accessibility

- The value is announced with its label.
`;

function builtItem(name: string, content: string, extra: Record<string, unknown> = {}) {
  return registryItem.parse({
    name,
    kind: "component",
    version: "1.2.0",
    title: name === "data-card" ? "Data card" : "Badge",
    summary: name === "data-card" ? "A number with a label and a trend." : "A short label.",
    status: "stable",
    files: [{ path: `${name}.tsx`, target: "ui", content, sha256: integrity(content) }],
    packages: ["tailwind-variants"],
    ...extra,
  });
}

const dataCard = builtItem(
  "data-card",
  'import { Badge } from "@/components/ui/badge";\nexport function DataCard() {\n  return <Badge />;\n}\n',
  { uses: ["badge"], docs },
);
const badge = builtItem("badge", "export function Badge() {\n  return null;\n}\n");
const marqueeControls = [
  {
    prop: "speed",
    label: "Speed",
    control: "select",
    default: "normal",
    options: [
      { value: "slow", label: "Slow" },
      { value: "normal", label: "Normal" },
      { value: "fast", label: "Fast" },
    ],
  },
  { prop: "reverse", label: "Reverse", control: "toggle", default: false },
];
const marquee = builtItem("marquee", "export function Marquee() {\n  return null;\n}\n", {
  meta: {
    family: "carousels",
    tags: [],
    reducedMotion: "The items stand still.",
    controls: marqueeControls,
  },
});

/** Kolam's public registry as /r/index.json and /r/<name>.json serve it. */
const files: Record<string, unknown> = {
  [`${base}/index.json`]: registryIndex.parse({
    name: "kolam",
    items: [
      {
        name: "data-card",
        kind: "component",
        version: "1.2.0",
        title: "Data card",
        summary: dataCard.summary,
        status: "stable",
      },
      {
        name: "badge",
        kind: "component",
        version: "1.2.0",
        title: "Badge",
        summary: badge.summary,
        status: "stable",
      },
      {
        name: "bento-01",
        kind: "block",
        version: "1.0.0",
        title: "Bento grid",
        summary: "Cards of different sizes for a feature overview.",
        status: "stable",
        pro: true,
      },
      {
        name: "old-card",
        kind: "component",
        version: "0.9.0",
        title: "Old card",
        summary: "A card with a label.",
        status: "deprecated",
        deprecatedBy: "data-card",
      },
    ],
  }),
  [`${base}/data-card.json`]: dataCard,
  [`${base}/badge.json`]: badge,
  [`${base}/marquee.json`]: marquee,
};

function fakeRegistry() {
  const requested: { url: string; headers: Headers }[] = [];
  const fetchFn: typeof fetch = async (input, init) => {
    const url = String(input instanceof Request ? input.url : input);
    requested.push({ url, headers: new Headers(init?.headers) });
    const body = files[url];
    return body === undefined
      ? new Response("Not found", { status: 404 })
      : Response.json(body, { headers: { "Content-Type": "application/json" } });
  };
  return { fetchFn, requested };
}

function setup(options: { limiter?: RateLimiter; headers?: Record<string, string> } = {}) {
  const registry = fakeRegistry();
  const limiter = options.limiter ?? createRateLimiter();
  const handler = (request: Request) =>
    handleMcpRequest(request, {
      registry: { baseUrl: base, headers: { Accept: "application/json" } },
      fetch: registry.fetchFn,
      limiter,
      version: "1.0.0",
    });
  const transport = new StreamableHTTPClientTransport(new URL("https://kolam.test/mcp"), {
    fetch: (input, init) => handler(new Request(input, init)),
    requestInit: { headers: { "CF-Connecting-IP": "203.0.113.7", ...options.headers } },
  });
  const client = new Client({ name: "test-agent", version: "1.0.0" });
  return { client, transport, handler, registry };
}

async function connected(options?: Parameters<typeof setup>[0]) {
  const context = setup(options);
  await context.client.connect(context.transport);
  return context;
}

type ToolCall = Awaited<ReturnType<Client["callTool"]>>;
const structured = (result: ToolCall) => result.structuredContent as Record<string, unknown>;

describe("US-CLI-49", () => {
  it("offers exactly kolam_search and kolam_get_item, both read-only, without a token", async () => {
    const { client } = await connected();
    const { tools } = await client.listTools();
    expect(tools.map((tool) => tool.name).sort()).toEqual(["kolam_get_item", "kolam_search"]);
    for (const tool of tools) expect(tool.annotations?.readOnlyHint).toBe(true);
  });

  it("never offers kolam_diff, kolam_audit or any tool that writes", async () => {
    const { client } = await connected();
    const names = (await client.listTools()).tools.map((tool) => tool.name);
    for (const local of [
      "kolam_diff",
      "kolam_audit",
      "kolam_add",
      "kolam_get_theme",
      "kolam_apply_theme",
    ]) {
      expect(names).not.toContain(local);
    }
    const call = await client.callTool({ name: "kolam_diff", arguments: {} });
    expect(call.isError).toBe(true);
  });

  it("searches free and Pro items in the public index with the local result shape", async () => {
    const { client, registry } = await connected();
    const result = await client.callTool({ name: "kolam_search", arguments: { query: "card" } });
    expect(result.isError).toBeFalsy();
    const body = structured(result) as { items: Record<string, unknown>[]; total: number };
    expect(body.total).toBe(2);
    expect(body.items[0]).toEqual({
      name: "data-card",
      registry: "kolam",
      kind: "component",
      title: "Data card",
      summary: "A number with a label and a trend.",
      version: "1.2.0",
      status: "stable",
      pro: false,
      install: "npx kolamui add data-card",
    });
    // Deprecated items are left out, as kolam mcp does.
    expect(body.items.map((item) => item.name)).not.toContain("old-card");
    const pro = await client.callTool({ name: "kolam_search", arguments: { query: "bento" } });
    const proBody = structured(pro) as { items: Record<string, unknown>[] };
    expect(proBody.items[0]).toMatchObject({ name: "bento-01", pro: true });
    expect(registry.requested.every((request) => request.url.startsWith(base))).toBe(true);
  });

  it("reads a free item with its files, docs, usage and accessibility notes", async () => {
    const { client } = await connected();
    const result = await client.callTool({
      name: "kolam_get_item",
      arguments: { name: "data-card" },
    });
    expect(result.isError).toBeFalsy();
    const body = structured(result);
    expect(Object.keys(body).sort()).toEqual(
      [
        "name",
        "registry",
        "kind",
        "title",
        "summary",
        "version",
        "status",
        "pro",
        "uses",
        "packages",
        "files",
        "docs",
        "usage",
        "accessibility",
        "controls",
        "presets",
        "install",
      ].sort(),
    );
    expect(body).toMatchObject({
      name: "data-card",
      registry: "kolam",
      pro: false,
      uses: ["badge"],
      packages: ["tailwind-variants"],
      usage: '<DataCard label="Active members" value={1284} />',
      accessibility: "- The value is announced with its label.",
      controls: null,
      install: "npx kolamui add data-card",
    });
    expect(body.files).toEqual([
      { path: "components/ui/data-card.tsx", content: dataCard.files[0]?.content },
    ]);
  });

  it("returns an effect's playground controls from meta.controls (US-MOT-41)", async () => {
    const { client } = await connected();
    const result = await client.callTool({
      name: "kolam_get_item",
      arguments: { name: "marquee" },
    });
    expect(result.isError).toBeFalsy();
    expect(structured(result).controls).toEqual(marqueeControls);
  });

  it("returns Pro items as metadata only, with no files", async () => {
    const { client, registry } = await connected();
    const result = await client.callTool({
      name: "kolam_get_item",
      arguments: { name: "bento-01" },
    });
    expect(result.isError).toBeFalsy();
    expect(structured(result)).toMatchObject({ name: "bento-01", pro: true, files: [] });
    expect(registry.requested.some((request) => request.url.includes("bento-01"))).toBe(false);
  });

  it("answers an unknown item with E_NOT_FOUND as an error result", async () => {
    const { client } = await connected();
    const result = await client.callTool({ name: "kolam_get_item", arguments: { name: "nope" } });
    expect(result.isError).toBe(true);
    expect(structured(result)).toMatchObject({ error: { code: "E_NOT_FOUND" } });
  });

  it("gives every call its own X-Kolam-Run and never touches files", async () => {
    const { client, registry } = await connected();
    await client.callTool({ name: "kolam_search", arguments: { query: "card" } });
    await client.callTool({ name: "kolam_search", arguments: { query: "badge" } });
    const runs = new Set(registry.requested.map((request) => request.headers.get("x-kolam-run")));
    expect(runs.size).toBe(2);
    expect(registry.requested.every((request) => request.url.startsWith("https://"))).toBe(true);
  });

  it("ignores a bearer token before phase 6 and offers only the two public tools", async () => {
    const { client } = await connected({ headers: { Authorization: "Bearer kolam_pat_123" } });
    const names = (await client.listTools()).tools.map((tool) => tool.name).sort();
    expect(names).toEqual(["kolam_get_item", "kolam_search"]);
    const result = await client.callTool({ name: "kolam_search", arguments: { query: "card" } });
    expect(result.isError).toBeFalsy();
  });

  it("returns E_RATE_LIMITED after 60 anonymous calls in a minute from one IP", async () => {
    let time = 1_000_000;
    const limiter = createRateLimiter({ now: () => time });
    const { client } = await connected({ limiter });
    // connect() made two requests (initialize and the initialized notification).
    for (let call = 3; call <= 60; call++) {
      const result = await client.callTool({ name: "kolam_search", arguments: { query: "card" } });
      expect(result.isError, `call ${call}`).toBeFalsy();
    }
    time += 15_000;
    const limited = await client.callTool({ name: "kolam_search", arguments: { query: "card" } });
    expect(limited.isError).toBe(true);
    expect(structured(limited)).toEqual({
      error: { code: "E_RATE_LIMITED", message: "Too many requests. Try again in 45 seconds." },
    });
    // A new window starts a minute after the first call.
    time += 45_000;
    const again = await client.callTool({ name: "kolam_search", arguments: { query: "card" } });
    expect(again.isError).toBeFalsy();
  });

  it("counts each IP on its own and lets the Workers binding decide on the Worker", async () => {
    let allowed = false;
    const limiter = createRateLimiter({
      binding: { limit: async () => ({ success: allowed }) },
    });
    const first = await limiter.check("198.51.100.1");
    expect(first.allowed).toBe(false);
    allowed = true;
    expect((await limiter.check("198.51.100.1")).allowed).toBe(true);
    const local = createRateLimiter({ limit: 1 });
    expect((await local.check("a")).allowed).toBe(true);
    expect((await local.check("b")).allowed).toBe(true);
    expect((await local.check("a")).allowed).toBe(false);
  });

  it("answers GET with 405 and preflight requests with CORS headers", async () => {
    const { handler } = setup();
    const get = await handler(new Request("https://kolam.test/mcp"));
    expect(get.status).toBe(405);
    const preflight = await handler(new Request("https://kolam.test/mcp", { method: "OPTIONS" }));
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get("access-control-allow-origin")).toBe("*");
  });
});
