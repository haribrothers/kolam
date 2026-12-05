import { readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { closeSessions, connect } from "./mcp-client";
import { acmeItems, kolamItems, rootAliasProject, snapshot } from "./mcp-fixtures";
import { button, file, installed, v140 } from "./merge-fixtures";
import { cleanup, kolam, readJson, registry } from "./support";

afterEach(async () => {
  await closeSessions();
  await cleanup();
});

const exists = (target: string) =>
  stat(target).then(
    () => true,
    () => false,
  );

async function setUp(extra: Record<string, unknown> = {}) {
  const kolamRegistry = await registry(kolamItems);
  const acme = await registry(acmeItems);
  const dir = await rootAliasProject({
    registries: { "@acme": `${acme.url}/{name}.json` },
    ...extra,
  });
  const env = { KOLAM_REGISTRY_URL: kolamRegistry.url };
  return { dir, env, kolamRegistry, acme };
}

/** button 1.3.0 installed, its size edited, and 1.4.0 changing the same line upstream. */
async function conflicting() {
  const p = await installed();
  await p.edit('size = "h-9"', 'size = "h-10"');
  await p.server.publish([button("1.4.0", v140())]);
  return p;
}

describe("US-CLI-28 Let agents add items and themes safely", () => {
  it("adds an item with the project's settings and lists what it wrote", async () => {
    const { dir, env } = await setUp();
    expect((await kolam(["add", "badge"], { cwd: dir, env })).exitCode).toBe(0);
    const session = await connect(dir, { env });
    const result = await session.call("kolam_add", { items: ["pricing-02"] });
    expect(result.isError, result.text).toBe(false);
    const lines = result.text.split("\n");
    expect(lines.slice(0, 3)).toEqual([
      "+ components/blocks/pricing-02/pricing-02.tsx",
      "+ components/ui/segmented-control.tsx",
      "= badge (already installed)",
    ]);
    expect(await exists(path.join(dir, "components/blocks/pricing-02/pricing-02.tsx"))).toBe(true);
    const lock = await readJson(path.join(dir, "kolam.lock"));
    expect(Object.keys(lock.items).sort()).toEqual(["badge", "pricing-02", "segmented-control"]);
    // Kolam's own packages install without asking, as with the CLI.
    expect(await session.installs()).toEqual(["npm install clsx"]);
  });

  it("writes nothing for a file with a conflict and returns the hunks so the agent can ask", async () => {
    const p = await conflicting();
    const before = await p.read();
    const lockBefore = await readFile(path.join(p.dir, "kolam.lock"), "utf8");
    const session = await connect(p.dir, { env: p.env });
    const result = await session.call("kolam_add", { items: ["button"] });
    expect(result.isError).toBe(true);
    expect(result.text).toContain(`! ${file} (conflict, not written)`);
    const error = result.data.error as { code: string; message: string; conflicts: unknown[] };
    expect(error.code).toBe("E_MERGE_UNRESOLVED");
    expect(error.message).toContain('call kolam_add again with prefer: "yours" or "registry"');
    expect(error.conflicts).toEqual([
      expect.objectContaining({
        path: file,
        label: "Sizes",
        yours: 'export const size = "h-10";',
        registry: 'export const size = "h-control-md";',
      }),
    ]);
    expect(await p.read()).toBe(before);
    expect(await readFile(path.join(p.dir, "kolam.lock"), "utf8")).toBe(lockBefore);
  });

  it.each(["yours", "registry"] as const)(
    "settles conflicts with prefer: %s exactly as kolam add --prefer does",
    async (prefer) => {
      const viaMcp = await conflicting();
      const viaCli = await conflicting();
      const session = await connect(viaMcp.dir, { env: viaMcp.env });
      const result = await session.call("kolam_add", { items: ["button"], prefer });
      expect(result.isError, result.text).toBe(false);
      const cli = await kolam(["add", "button", "--prefer", prefer], {
        cwd: viaCli.dir,
        env: viaCli.env,
      });
      expect(cli.exitCode, cli.stdout).toBe(0);
      expect(await viaMcp.read()).toBe(await viaCli.read());
      expect(await viaMcp.read()).toContain(
        prefer === "yours" ? 'size = "h-10"' : 'size = "h-control-md"',
      );
      const lockMcp = await readJson(path.join(viaMcp.dir, "kolam.lock"));
      const lockCli = await readJson(path.join(viaCli.dir, "kolam.lock"));
      // Each project has its own test registry, so only the source URL differs.
      const { source: _a, ...mcpEntry } = lockMcp.items.button;
      const { source: _b, ...cliEntry } = lockCli.items.button;
      expect(mcpEntry).toEqual(cliEntry);
    },
  );

  it("applies a built-in theme to the CSS file and kolam.json", async () => {
    const { dir, env } = await setUp();
    await rm(path.join(dir, "kolam.json"));
    expect((await kolam(["init", "--yes", "--no-ai"], { cwd: dir })).exitCode).toBe(0);
    const session = await connect(dir, { env });
    const result = await session.call("kolam_apply_theme", { themeId: "peacock" });
    expect(result.isError, result.text).toBe(false);
    const css = await readFile(path.join(dir, "src/app/globals.css"), "utf8");
    expect(css).toContain("/* kolam:theme peacock */");
    expect(css).not.toContain("/* kolam:theme kolam */");
    expect((await readJson(path.join(dir, "kolam.json"))).theme).toBe("peacock");
    expect(result.text).toContain("~ src/app/globals.css (theme peacock)");
  });

  it("refuses studio: themes with E_VALIDATION until Studio themes exist", async () => {
    const { dir, env } = await setUp();
    const before = await snapshot(dir);
    const session = await connect(dir, { env });
    const result = await session.call("kolam_apply_theme", { themeId: "studio:abc123" });
    expect(result.isError).toBe(true);
    expect(result.data).toMatchObject({ error: { code: "E_VALIDATION" } });
    expect(await snapshot(dir)).toEqual(before);
  });

  it("asks before replacing a theme block with local changes", async () => {
    const { dir, env } = await setUp();
    await rm(path.join(dir, "kolam.json"));
    expect((await kolam(["init", "--yes", "--no-ai"], { cwd: dir })).exitCode).toBe(0);
    const cssFile = path.join(dir, "src/app/globals.css");
    const edited = (await readFile(cssFile, "utf8")).replace("--layout-style: flat;", "--x: 1;");
    await writeFile(cssFile, edited);
    const session = await connect(dir, { env });
    const result = await session.call("kolam_apply_theme", { themeId: "peacock" });
    expect(result.isError).toBe(true);
    expect(result.data).toMatchObject({ error: { code: "E_CONFIRM_REQUIRED" } });
    expect(await readFile(cssFile, "utf8")).toBe(edited);
  });

  it("keeps the previous versions in .kolam/backup, as the CLI does", async () => {
    const p = await conflicting();
    const before = await p.read();
    const session = await connect(p.dir, { env: p.env });
    const added = await session.call("kolam_add", { items: ["button"], prefer: "registry" });
    expect(added.isError, added.text).toBe(false);
    const backup = (added.data as { backup: string }).backup;
    expect(backup).toMatch(/^\.kolam\/backup\//);
    expect(await readFile(path.join(p.dir, backup, file), "utf8")).toBe(before);

    // The theme tool backs up the CSS file and kolam.json before it writes.
    await rm(path.join(p.dir, "kolam.json"));
    expect((await kolam(["init", "--yes", "--no-ai"], { cwd: p.dir })).exitCode).toBe(0);
    const css = await readFile(path.join(p.dir, "src/app/globals.css"), "utf8");
    const themed = await session.call("kolam_apply_theme", { themeId: "turmeric" });
    expect(themed.isError, themed.text).toBe(false);
    const themeBackup = (themed.data as { backup: string }).backup;
    expect(await readFile(path.join(p.dir, themeBackup, "src/app/globals.css"), "utf8")).toBe(css);
    const manifest = await readJson(path.join(p.dir, themeBackup, "manifest.json"));
    expect(manifest.modified).toEqual(["src/app/globals.css", "kolam.json"]);
    // kolam restore undoes it like any other run.
    const restore = await kolam(["restore"], { cwd: p.dir });
    expect(restore.exitCode, restore.stdout).toBe(0);
    expect(await readFile(path.join(p.dir, "src/app/globals.css"), "utf8")).toBe(css);
  });

  it.each([["github:acme/acme-ui/data-card"], ["https://acme.dev/r/data-card.json"]])(
    "refuses %s unless kolam.json allows remote sources",
    async (source) => {
      const { dir, env, kolamRegistry } = await setUp();
      const before = await snapshot(dir);
      const session = await connect(dir, { env });
      const result = await session.call("kolam_add", { items: [source] });
      expect(result.isError).toBe(true);
      expect(result.data).toMatchObject({ error: { code: "E_SOURCE_NOT_ALLOWED" } });
      expect(result.text).toContain(
        "This project only lets agents install from Kolam and the registries in kolam.json.",
      );
      expect(await snapshot(dir)).toEqual(before);
      expect(kolamRegistry.requests).toEqual([]);
    },
  );

  it("installs from a URL once kolam.json sets mcp.allowRemoteSources", async () => {
    const { dir, env, acme } = await setUp({ mcp: { allowRemoteSources: true } });
    const session = await connect(dir, { env });
    const result = await session.call("kolam_add", { items: [`${acme.url}/pricing-table.json`] });
    expect(result.isError, result.text).toBe(false);
    expect(result.text).toContain("+ components/blocks/pricing-table/pricing-table.tsx");
  });

  it("asks before installing npm packages a non-Kolam registry wants", async () => {
    const { dir, env } = await setUp();
    const before = await snapshot(dir);
    const session = await connect(dir, { env });
    const result = await session.call("kolam_add", { items: ["@acme/data-card"] });
    expect(result.isError).toBe(true);
    expect(result.data).toMatchObject({
      error: { code: "E_CONFIRM_REQUIRED", item: "@acme/data-card", packages: ["acme-charts"] },
    });
    expect(result.text).toContain("allowPackages: true");
    expect(await snapshot(dir)).toEqual(before);
    expect(await session.installs()).toEqual([]);

    const allowed = await session.call("kolam_add", {
      items: ["@acme/data-card"],
      allowPackages: true,
    });
    expect(allowed.isError, allowed.text).toBe(false);
    expect(await session.installs()).toEqual(["npm install acme-charts"]);
  });

  it("never falls back to another registry for a scope missing from kolam.json", async () => {
    const { dir, env, kolamRegistry, acme } = await setUp();
    const session = await connect(dir, { env });
    const result = await session.call("kolam_add", { items: ["@other/data-card"] });
    expect(result.isError).toBe(true);
    expect(result.data).toMatchObject({
      error: {
        code: "E_NOT_FOUND",
        message: "No registry for @other. Add it to registries in kolam.json.",
      },
    });
    expect(kolamRegistry.requests).toEqual([]);
    expect(acme.requests).toEqual([]);
    expect(await readdir(dir)).not.toContain("kolam.lock");
  });
});
