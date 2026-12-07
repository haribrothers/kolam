import { readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { closeSessions, connect } from "./mcp-client";
import { acmeItems, kolamItems, rootAliasProject, snapshot } from "./mcp-fixtures";
import { cleanup, kolam, registry } from "./support";

afterEach(async () => {
  await closeSessions();
  await cleanup();
});

async function setUp() {
  const kolamRegistry = await registry(kolamItems);
  const acme = await registry(acmeItems);
  const dir = await rootAliasProject({ registries: { "@acme": `${acme.url}/{name}.json` } });
  const env = { KOLAM_REGISTRY_URL: kolamRegistry.url };
  return { dir, env, kolamRegistry, acme };
}

describe("US-CLI-27 Let agents search, read, diff and audit", () => {
  it("searches every registry in kolam.json and returns what an agent needs to pick", async () => {
    const { dir, env } = await setUp();
    const session = await connect(dir, { env });
    const result = await session.call("kolam_search", { query: "pricing monthly yearly switch" });
    expect(result.isError, result.text).toBe(false);
    const items = result.data.items as Record<string, unknown>[];
    expect(items.map((item) => item.name)).toEqual([
      "pricing-02",
      "@acme/pricing-table",
      "pricing-01",
    ]);
    expect(items[0]).toEqual({
      name: "pricing-02",
      registry: "kolam",
      kind: "block",
      title: "Pricing with billing switch",
      summary: "Three plans with a monthly and yearly switch.",
      version: "1.0.0",
      status: "stable",
      pro: false,
      install: "npx kolamui add pricing-02",
    });
    expect(items[1]).toMatchObject({
      registry: "@acme",
      install: "npx kolamui add @acme/pricing-table",
    });
  });

  it("marks every search result pro: false before Pro items exist", async () => {
    const { dir, env } = await setUp();
    const session = await connect(dir, { env });
    const result = await session.call("kolam_search", { query: "card button pricing" });
    for (const item of result.data.items as { pro: boolean }[]) expect(item.pro).toBe(false);
  });

  it("filters search results by kind", async () => {
    const { dir, env } = await setUp();
    const session = await connect(dir, { env });
    const result = await session.call("kolam_search", { query: "pricing", kind: "component" });
    expect(result.data.items).toEqual([]);
  });

  it("reads an item with its files, docs, usage, dependencies and accessibility notes", async () => {
    const { dir, env } = await setUp();
    const session = await connect(dir, { env });
    const result = await session.call("kolam_get_item", { name: "pricing-02" });
    expect(result.isError, result.text).toBe(false);
    const item = result.data;
    expect(item).toMatchObject({
      name: "pricing-02",
      kind: "block",
      version: "1.0.0",
      status: "stable",
      pro: false,
      uses: ["segmented-control", "badge"],
      packages: ["clsx"],
    });
    expect(item.files).toEqual([
      {
        path: "components/blocks/pricing-02/pricing-02.tsx",
        content: expect.stringContaining('from "@/components/ui/badge"'),
      },
    ]);
    expect(item.docs).toContain("# Pricing with billing switch");
    expect(item.usage).toContain("<Pricing02 />");
    expect(item.accessibility).toContain("arrow keys move between monthly and yearly");
  });

  it("reads the project's theme and its current token values from the CSS file", async () => {
    const { dir, env } = await setUp();
    // init writes the theme block; turmeric shows the values come from the file, not defaults.
    await rm(path.join(dir, "kolam.json"));
    const init = await kolam(["init", "--yes", "--no-ai", "--theme", "turmeric"], { cwd: dir });
    expect(init.exitCode, init.stdout).toBe(0);
    const css = await readFile(path.join(dir, "src/app/globals.css"), "utf8");
    const before = await snapshot(dir);

    const session = await connect(dir, { env });
    const result = await session.call("kolam_get_theme");
    expect(result.isError, result.text).toBe(false);
    expect(result.data).toMatchObject({
      themeId: "turmeric",
      css: "src/app/globals.css",
      edited: false,
    });
    const tokens = result.data.tokens as {
      light: Record<string, string>;
      dark: Record<string, string>;
    };
    expect(Object.keys(tokens.light).length).toBeGreaterThan(20);
    expect(Object.keys(tokens.dark).length).toBeGreaterThan(5);
    // A value an agent can use as is, matching the file.
    const accent = tokens.light.accent as string;
    expect(accent).toMatch(/^#[0-9a-f]{6}$/);
    expect(css).toContain(accent);
    expect(await snapshot(dir)).toEqual(before);
  });

  it("reads a built-in theme's tokens by id, and refuses Studio themes until they exist", async () => {
    const { dir, env } = await setUp();
    const session = await connect(dir, { env });
    const peacock = await session.call("kolam_get_theme", { themeId: "peacock" });
    expect(peacock.isError, peacock.text).toBe(false);
    expect(peacock.data).toMatchObject({ themeId: "peacock", applied: false });
    const studio = await session.call("kolam_get_theme", { themeId: "studio:abc123" });
    expect(studio.isError).toBe(true);
    expect(studio.data).toMatchObject({ error: { code: "E_VALIDATION" } });
  });

  it("diffs an edited item exactly as kolam diff --json does", async () => {
    const { dir, env, kolamRegistry } = await setUp();
    expect((await kolam(["add", "button"], { cwd: dir, env })).exitCode).toBe(0);
    const file = path.join(dir, "components/ui/button.tsx");
    await writeFile(
      file,
      (await readFile(file, "utf8")).replace('type="button"', 'type="button" data-edited'),
    );
    await kolamRegistry.publish([
      {
        name: "button",
        version: "1.1.0",
        files: {
          "registry/ui/button.tsx":
            'export function Button(props: { size?: string; children?: unknown }) {\n  return <button type="button">{String(props.children)}</button>;\n}\n\nexport const buttonVersion = 2;\n',
        },
      },
    ]);
    const session = await connect(dir, { env });
    for (const items of [["button"], undefined]) {
      const cli = await kolam(["diff", ...(items ?? []), "--json"], { cwd: dir, env });
      const expected = JSON.parse(cli.stdout).result;
      const result = await session.call("kolam_diff", items ? { items } : {});
      expect(result.isError, result.text).toBe(false);
      expect(result.data).toEqual(expected);
    }
    const one = await session.call("kolam_diff", { items: ["button"] });
    expect((one.data.items as { hunks: unknown[] }[])[0]?.hunks.length).toBeGreaterThan(0);
  });

  it("reports raw colours and icon buttons without a label with file and line", async () => {
    const { dir, env } = await setUp();
    expect((await kolam(["add", "button"], { cwd: dir, env })).exitCode).toBe(0);
    await writeFile(
      path.join(dir, "src/app/page.tsx"),
      [
        'import { Button } from "@/components/ui/button";',
        "",
        "function XIcon() {",
        "  return null;",
        "}",
        "",
        "export default function Page() {",
        "  return (",
        '    <main className="bg-[#E0502A] p-4">',
        '      <Button size="icon">',
        "        <XIcon />",
        "      </Button>",
        '      <Button size="icon" aria-label="Close">',
        "        <XIcon />",
        "      </Button>",
        "    </main>",
        "  );",
        "}",
        "",
      ].join("\n"),
    );
    const session = await connect(dir, { env });
    const result = await session.call("kolam_audit");
    expect(result.isError, result.text).toBe(false);
    const issues = result.data.issues as { file: string; line: number; kind: string }[];
    expect(issues).toContainEqual(
      expect.objectContaining({
        file: "src/app/page.tsx",
        line: 9,
        kind: "raw-colour",
        text: "#E0502A",
      }),
    );
    expect(issues).toContainEqual(
      expect.objectContaining({ file: "src/app/page.tsx", line: 10, kind: "missing-label" }),
    );
    expect(issues.filter((issue) => issue.kind === "missing-label")).toHaveLength(1);

    const scoped = await session.call("kolam_audit", { path: "components" });
    expect(scoped.data.issues).toEqual([]);
    const outside = await session.call("kolam_audit", { path: "../" });
    expect(outside.data).toMatchObject({ error: { code: "E_VALIDATION" } });
  });

  it("lists an installed component that no file imports as unused", async () => {
    const { dir, env } = await setUp();
    expect((await kolam(["add", "button", "badge"], { cwd: dir, env })).exitCode).toBe(0);
    await writeFile(
      path.join(dir, "src/app/page.tsx"),
      'import { Button } from "@/components/ui/button";\n\nexport default function Page() {\n  return <Button>Save</Button>;\n}\n',
    );
    const session = await connect(dir, { env });
    const result = await session.call("kolam_audit");
    const unused = result.data.unused as { name: string; files: string[] }[];
    expect(unused).toEqual([
      expect.objectContaining({ name: "badge", files: ["components/ui/badge.tsx"] }),
    ]);
  });

  it("changes no file in the project, whatever read tool runs", async () => {
    const { dir, env } = await setUp();
    expect((await kolam(["add", "button"], { cwd: dir, env })).exitCode).toBe(0);
    const before = await snapshot(dir);
    const session = await connect(dir, { env });
    await session.call("kolam_search", { query: "pricing" });
    await session.call("kolam_get_item", { name: "pricing-02" });
    await session.call("kolam_get_theme");
    await session.call("kolam_diff");
    await session.call("kolam_audit");
    expect(await snapshot(dir)).toEqual(before);
  });

  it("sends one X-Kolam-Run id with every registry request of a tool call", async () => {
    const { dir, env, kolamRegistry } = await setUp();
    const session = await connect(dir, { env });
    await session.call("kolam_get_item", { name: "pricing-02" });
    const first = kolamRegistry.requests.map((r) => r.run);
    expect(first.length).toBeGreaterThan(1);
    expect(new Set(first).size).toBe(1);
    expect(first[0]).toMatch(/^[0-9a-f-]{36}$/);
    await session.call("kolam_search", { query: "pricing" });
    const second = kolamRegistry.requests.slice(first.length).map((r) => r.run);
    expect(second.length).toBeGreaterThan(0);
    expect(second[0]).not.toBe(first[0]);
  });
});
