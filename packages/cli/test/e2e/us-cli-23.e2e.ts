import { readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { kolamPieces } from "./authoring";
import { cleanup, kolam, project, readJson, registry, type TestItem } from "./support";

afterEach(cleanup);

const exists = (file: string) =>
  stat(file).then(
    () => true,
    () => false,
  );

const acmeItems: TestItem[] = [
  {
    name: "data-card",
    version: "1.2.0",
    uses: ["card", "badge", "use-count-up"],
    packages: ["@kolamui/motion"],
    files: {
      "registry/ui/data-card.tsx":
        'import { Card } from "@/components/ui/card";\nexport function DataCard() {\n  return <Card />;\n}\n',
    },
  },
  {
    name: "use-count-up",
    kind: "hook",
    version: "1.0.0",
    files: { "registry/hooks/use-count-up.ts": "export function useCountUp() {}\n" },
  },
  {
    name: "invoice-01",
    kind: "block",
    version: "0.3.0",
    status: "preview",
    title: "Invoice",
    summary: "An invoice with line items and totals.",
    files: { "registry/blocks/invoice-01/invoice-01.tsx": "export const a = 1;\n" },
  },
];

async function setUp(registries: Record<string, unknown>) {
  const dir = await project("next-app");
  // The fixture lists @kolamui/motion so installed files type-check; this project doesn't have it.
  const manifest = await readJson(path.join(dir, "package.json"));
  delete manifest.dependencies["@kolamui/motion"];
  await writeFile(path.join(dir, "package.json"), JSON.stringify(manifest, null, 2));
  await writeFile(
    path.join(dir, "kolam.json"),
    JSON.stringify({ tailwind: { css: "src/app/globals.css" }, rsc: true, registries }),
  );
  return dir;
}

describe("US-CLI-23", () => {
  it("installs a scoped item and what it uses from each registry, and says which came from where", async () => {
    const kolamRegistry = await registry(kolamPieces);
    const acme = await registry(acmeItems);
    const dir = await setUp({ "@acme": `${acme.url}/{name}.json` });
    const run = await kolam(["add", "@acme/data-card", "--yes", "--allow-packages"], {
      cwd: dir,
      env: { KOLAM_REGISTRY_URL: kolamRegistry.url },
    });
    expect(run.exitCode).toBe(0);
    const lines = run.stdout.split("\n");
    for (const line of [
      "✔ card, badge from kolam",
      "✔ data-card, use-count-up from @acme",
      "✔ Installed @kolamui/motion",
      "Done. 4 files added.",
    ]) {
      expect(lines).toContain(line);
    }
    expect(run.installs).toEqual(["npm install @kolamui/motion"]);
    const lock = await readJson(path.join(dir, "kolam.lock"));
    expect(lock.items["@acme/data-card"].registry).toBe("@acme");
    expect(lock.items["@acme/use-count-up"].registry).toBe("@acme");
    expect(lock.items.card.registry).toBe("kolam");
  });

  it("sends a header from the environment and never prints its value, even with --verbose", async () => {
    const kolamRegistry = await registry(kolamPieces);
    const acme = await registry(acmeItems, { token: "acme-secret-42" });
    const dir = await setUp({
      "@acme": {
        url: `${acme.url}/{name}.json`,
        headers: { Authorization: `Bearer ${"$"}{ACME_TOKEN}` },
      },
    });
    const run = await kolam(["add", "@acme/use-count-up", "--verbose"], {
      cwd: dir,
      env: { KOLAM_REGISTRY_URL: kolamRegistry.url, ACME_TOKEN: "acme-secret-42" },
    });
    expect(run.exitCode).toBe(0);
    expect(acme.requests.some((r) => r.authorization === "Bearer acme-secret-42")).toBe(true);
    expect(run.stderr).toContain("GET ");
    expect(run.stdout + run.stderr).not.toContain("acme-secret-42");
  });

  it("exits 3 with E_UNAUTHENTICATED on a 401 and E_FORBIDDEN on a 403", async () => {
    const acme = await registry(acmeItems, { token: "right" });
    const open = await setUp({ "@acme": `${acme.url}/{name}.json` });
    const missing = await kolam(["add", "@acme/use-count-up", "--json"], { cwd: open });
    expect(missing.exitCode).toBe(3);
    expect(JSON.parse(missing.stdout).error).toEqual({
      code: "E_UNAUTHENTICATED",
      message: `registries.@acme returned 401. Add a headers entry with a token, e.g. ${"$"}{ACME_TOKEN}.`,
    });
    const wrong = await setUp({
      "@acme": { url: `${acme.url}/{name}.json`, headers: { Authorization: "Bearer wrong" } },
    });
    const refused = await kolam(["add", "@acme/use-count-up"], { cwd: wrong });
    expect(refused.exitCode).toBe(3);
    expect(refused.stdout).toContain(
      "✖ registries.@acme returned 403. Your token can't read this item.",
    );
  });

  it("finds a scoped registry's items in kolam search through its index", async () => {
    const kolamRegistry = await registry(kolamPieces);
    const acme = await registry(acmeItems);
    for (const entry of [
      `${acme.url}/{name}.json`,
      { url: `${acme.url}/{name}/{version}.json`, index: `${acme.url}/index.json` },
    ]) {
      const dir = await setUp({ "@acme": entry });
      const run = await kolam(["search", "invoice", "--json"], {
        cwd: dir,
        env: { KOLAM_REGISTRY_URL: kolamRegistry.url },
      });
      expect(run.exitCode).toBe(0);
      expect(JSON.parse(run.stdout).result.items).toContainEqual(
        expect.objectContaining({
          name: "@acme/invoice-01",
          registry: "@acme",
          install: "npx kolamui add @acme/invoice-01",
        }),
      );
    }
  });

  it("installs from a template with {version}, taking the latest version from the index", async () => {
    const kolamRegistry = await registry(kolamPieces);
    const acme = await registry(acmeItems);
    const dir = await setUp({
      "@acme": { url: `${acme.url}/{name}/{version}.json`, index: `${acme.url}/index.json` },
    });
    const run = await kolam(["add", "@acme/use-count-up"], {
      cwd: dir,
      env: { KOLAM_REGISTRY_URL: kolamRegistry.url },
    });
    expect(run.exitCode).toBe(0);
    expect(acme.requests.map((r) => r.path)).toContain("/r/use-count-up/1.0.0.json");
  });

  it("refuses a registry over plain http, except on localhost", async () => {
    const dir = await setUp({ "@acme": "http://design.acme.example/r/{name}.json" });
    const run = await kolam(["add", "@acme/data-card"], { cwd: dir });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain(
      "registries.@acme: Use an https URL (http is allowed only for localhost).",
    );
  });

  it("refuses an unknown scope with E_NOT_FOUND and writes nothing, interactive or not", async () => {
    const dir = await setUp({});
    for (const args of [
      ["add", "@beta/chart"],
      ["add", "@beta/chart", "--yes"],
    ]) {
      const run = await kolam([...args, "--json"], { cwd: dir });
      expect(run.exitCode).toBe(1);
      expect(JSON.parse(run.stdout).error).toEqual({
        code: "E_NOT_FOUND",
        message: "No registry for @beta. Add it to registries in kolam.json.",
      });
    }
    expect(await exists(path.join(dir, "kolam.lock"))).toBe(false);
    expect(JSON.parse(await readFile(path.join(dir, "kolam.json"), "utf8")).registries).toEqual({});
  });

  it("installs a built item by URL, resolving its bare uses to Kolam", async () => {
    const kolamRegistry = await registry(kolamPieces);
    const acme = await registry([
      {
        name: "data-card",
        version: "1.2.0",
        uses: ["card", "badge"],
        files: { "registry/ui/data-card.tsx": "export const a = 1;\n" },
      },
    ]);
    const dir = await setUp({});
    const url = `${acme.url}/data-card.json`;
    const run = await kolam(["add", url], {
      cwd: dir,
      env: { KOLAM_REGISTRY_URL: kolamRegistry.url },
    });
    expect(run.exitCode).toBe(0);
    const lock = await readJson(path.join(dir, "kolam.lock"));
    expect(lock.items[url].registry).toBe(url);
    expect(lock.items.card.registry).toBe("kolam");
    expect(lock.items.badge.registry).toBe("kolam");
    expect(kolamRegistry.requests.map((r) => r.path)).toContain("/r/card.json");
  });
});
