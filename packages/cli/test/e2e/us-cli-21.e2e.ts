import { readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { kolamPieces, noChromium, registryProject } from "./authoring";
import { cleanup, kolam, project, readJson, registry, type TestItem } from "./support";

afterEach(cleanup);

const exists = (file: string) =>
  stat(file).then(
    () => true,
    () => false,
  );

const dataCard: TestItem = {
  name: "data-card",
  version: "1.2.0",
  uses: ["card", "badge"],
  files: {
    "registry/ui/data-card.tsx":
      'import { Badge } from "@/components/ui/badge";\nimport { Card } from "@/components/ui/card";\nexport function DataCard() {\n  return <Card><Badge>New</Badge></Card>;\n}\n',
  },
};

async function setUp(extra: Record<string, unknown> = {}) {
  const dir = await project("next-app");
  await writeFile(
    path.join(dir, "kolam.json"),
    JSON.stringify({ tailwind: { css: "src/app/globals.css" }, rsc: true, ...extra }),
  );
  return dir;
}

describe("US-CLI-21", () => {
  it("installs the Kolam items an item uses first, from the Kolam registry", async () => {
    const kolamRegistry = await registry(kolamPieces);
    const acme = await registry([dataCard]);
    const dir = await setUp({ registries: { "@acme": `${acme.url}/{name}.json` } });
    const run = await kolam(["add", "@acme/data-card", "--json"], {
      cwd: dir,
      env: { KOLAM_REGISTRY_URL: kolamRegistry.url },
    });
    expect(run.exitCode).toBe(0);
    const items = JSON.parse(run.stdout).result.items;
    expect(items.map((i: { name: string; registry: string }) => `${i.name}@${i.registry}`)).toEqual(
      ["card@kolam", "badge@kolam", "@acme/data-card@@acme"],
    );
    expect(await exists(path.join(dir, "src/components/ui/card.tsx"))).toBe(true);
    expect(await exists(path.join(dir, "src/components/ui/badge.tsx"))).toBe(true);
    expect(acme.requests.map((r) => r.path)).not.toContain("/r/card.json");
  });

  it("leaves an edited card alone instead of merging it", async () => {
    const kolamRegistry = await registry(kolamPieces);
    const acme = await registry([dataCard]);
    const dir = await setUp({ registries: { "@acme": `${acme.url}/{name}.json` } });
    const env = { KOLAM_REGISTRY_URL: kolamRegistry.url };
    await kolam(["add", "card"], { cwd: dir, env });
    const card = path.join(dir, "src/components/ui/card.tsx");
    await writeFile(card, `${await readFile(card, "utf8")}// my brand edit\n`);
    const lockBefore = (await readJson(path.join(dir, "kolam.lock"))).items.card;
    const run = await kolam(["add", "@acme/data-card"], { cwd: dir, env });
    expect(run.exitCode).toBe(0);
    expect(await readFile(card, "utf8")).toContain("// my brand edit");
    expect((await readJson(path.join(dir, "kolam.lock"))).items.card).toEqual(lockBefore);
    expect(run.stdout).not.toContain("card.tsx");
  });

  it("installs a Base UI-only item into a Radix project with a warning", async () => {
    const kolamRegistry = await registry(kolamPieces);
    const acme = await registry([{ ...dataCard, uses: [], primitives: ["base-ui"] }]);
    const dir = await setUp({
      primitives: "radix",
      registries: { "@acme": `${acme.url}/{name}.json` },
    });
    const run = await kolam(["add", "@acme/data-card"], {
      cwd: dir,
      env: { KOLAM_REGISTRY_URL: kolamRegistry.url },
    });
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain(
      "! @acme/data-card was only tested on Base UI. Check that it works with Radix in your project.",
    );
    expect(await exists(path.join(dir, "src/components/ui/data-card.tsx"))).toBe(true);
  });

  it("flags an item file that imports Base UI or Radix directly in kolam check", async () => {
    const kolamRegistry = await registry(kolamPieces);
    const dir = await registryProject(
      {
        name: "acme",
        items: [
          {
            name: "menu-card",
            kind: "component",
            version: "1.0.0",
            title: "Menu card",
            primitives: ["base-ui", "radix"],
            files: ["registry/ui/menu-card.tsx"],
          },
        ],
      },
      {
        "registry/ui/menu-card.tsx":
          'import { Menu } from "@base-ui/react/menu";\nimport { DropdownMenu } from "radix-ui";\n\nexport const parts = [Menu, DropdownMenu];\n',
      },
    );
    const run = await kolam(["check"], {
      cwd: dir,
      env: { KOLAM_REGISTRY_URL: kolamRegistry.url, ...(await noChromium()) },
    });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain(
      "✖ menu-card.tsx:1 imports @base-ui/react/menu directly. Import Kolam pieces from @/components/ui instead.",
    );
    expect(run.stdout).toContain(
      "✖ menu-card.tsx:2 imports radix-ui directly. Import Kolam pieces from @/components/ui instead.",
    );
  });

  it("refuses an item that uses a scope kolam.json doesn't list, writing nothing", async () => {
    const kolamRegistry = await registry(kolamPieces);
    const acme = await registry([{ ...dataCard, uses: ["card", "@other/chart"] }]);
    const dir = await setUp({ registries: { "@acme": `${acme.url}/{name}.json` } });
    const run = await kolam(["add", "@acme/data-card", "--json"], {
      cwd: dir,
      env: { KOLAM_REGISTRY_URL: kolamRegistry.url },
    });
    expect(run.exitCode).toBe(1);
    expect(JSON.parse(run.stdout).error).toMatchObject({
      code: "E_VALIDATION",
      message: "@acme/data-card needs @other/chart, but @other isn't in kolam.json registries.",
    });
    expect(await exists(path.join(dir, "kolam.lock"))).toBe(false);
    expect(await exists(path.join(dir, "src/components/ui"))).toBe(false);
  });

  it("resolves a name both registries have to Kolam, unless it is written as @scope/name", async () => {
    const kolamRegistry = await registry(kolamPieces);
    const acme = await registry([
      { ...dataCard, uses: ["badge"] },
      {
        name: "stat-card",
        version: "1.0.0",
        uses: ["@acme/badge"],
        files: { "registry/ui/stat-card.tsx": "export const s = 1;\n" },
      },
      {
        name: "badge",
        version: "3.0.0",
        files: { "registry/ui/acme-badge.tsx": "export const acmeBadge = 1;\n" },
      },
    ]);
    const dir = await setUp({ registries: { "@acme": `${acme.url}/{name}.json` } });
    const env = { KOLAM_REGISTRY_URL: kolamRegistry.url };
    await kolam(["add", "@acme/data-card"], { cwd: dir, env });
    let lock = await readJson(path.join(dir, "kolam.lock"));
    expect(lock.items.badge.registry).toBe("kolam");
    expect(lock.items["@acme/badge"]).toBeUndefined();
    await kolam(["add", "@acme/stat-card"], { cwd: dir, env });
    lock = await readJson(path.join(dir, "kolam.lock"));
    expect(lock.items["@acme/badge"].registry).toBe("@acme");
  });
});
