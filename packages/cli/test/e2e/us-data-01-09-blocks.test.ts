import { mkdtemp, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, kolam, project, readJson, registry, type TestItem } from "./support";

afterEach(cleanup);

interface SourceItem {
  name: string;
  kind: string;
  version: string;
  status?: TestItem["status"];
  uses?: string[];
  packages?: string[];
  primitives?: ("base-ui" | "radix")[];
  primitivePackages?: Record<string, string[]>;
  files: (string | { path: string; target: string })[];
  variants?: { radix?: { files: string[] } };
}

let out: string;
let manifest: { items: SourceItem[] };

// Kolam's own items, built from packages/ui the way the Kolam registry builds them. The registry
// build is a private workspace package, loaded by path so the CLI's type-check leaves it alone.
beforeAll(async () => {
  out = await mkdtemp(path.join(tmpdir(), "kolam-blocks-source-"));
  const build = new URL("../../../registry-build/src/kolam-items.ts", import.meta.url).href;
  const { writeSourceProject } = (await import(/* @vite-ignore */ build)) as {
    writeSourceProject(uiSrc: string, outDir: string): Promise<{ items: SourceItem[] }>;
  };
  manifest = await writeSourceProject(
    fileURLToPath(new URL("../../../ui/src", import.meta.url)),
    out,
  );
  return () => rm(out, { recursive: true, force: true });
}, 120_000);

/** A file list with each `folder/*` glob spelled out. */
async function expand(files: string[]): Promise<string[]> {
  const all: string[] = [];
  for (const file of files) {
    if (!file.endsWith("/*")) {
      all.push(file);
      continue;
    }
    const folder = file.slice(0, -2);
    for (const name of (await readdir(path.join(out, folder))).sort()) {
      all.push(`${folder}/${name}`);
    }
  }
  return all;
}

/** The item, everything it uses and everything those use, as test registry items. */
async function withUses(name: string): Promise<TestItem[]> {
  const byName = new Map(manifest.items.map((item) => [item.name, item]));
  const wanted = new Set<string>();
  const visit = (next: string) => {
    if (wanted.has(next)) return;
    const item = byName.get(next);
    if (!item) throw new Error(`no item ${next}`);
    wanted.add(next);
    for (const used of item.uses ?? []) visit(used);
  };
  visit(name);
  const read = async (files: string[]) =>
    Object.fromEntries(
      await Promise.all(
        files.map(async (file) => [file, await readFile(path.join(out, file), "utf8")] as const),
      ),
    );
  const items: TestItem[] = [];
  for (const itemName of wanted) {
    const item = byName.get(itemName) as SourceItem;
    const files = await expand(
      item.files.map((file) => (typeof file === "string" ? file : file.path)),
    );
    const first = item.files[0];
    const target = typeof first === "object" ? first.target : undefined;
    items.push({
      name: item.name,
      kind: item.kind as TestItem["kind"],
      version: item.version,
      status: item.status,
      ...(item.uses ? { uses: item.uses } : {}),
      ...(item.packages ? { packages: item.packages } : {}),
      ...(item.primitives ? { primitives: item.primitives } : {}),
      ...(item.primitivePackages ? { primitivePackages: item.primitivePackages } : {}),
      ...(target ? { target } : {}),
      files: await read(files),
      ...(item.variants?.radix ? { radixFiles: await read(item.variants.radix.files) } : {}),
    });
  }
  return items;
}

/** A Next.js project set up with kolam init that doesn't have the block's packages yet. */
async function setUp(drop: string[]) {
  const dir = await project("next-app");
  const pkg = await readJson(path.join(dir, "package.json"));
  for (const name of drop) delete pkg.dependencies[name];
  await writeFile(path.join(dir, "package.json"), JSON.stringify(pkg, null, 2));
  await writeFile(
    path.join(dir, "kolam.json"),
    JSON.stringify({ tailwind: { css: "src/app/globals.css" }, rsc: true }, null, 2),
  );
  return dir;
}

const exists = (file: string) =>
  stat(file).then(
    () => true,
    () => false,
  );

describe("US-DATA-01 kolam add data-table-01", () => {
  it("writes the block to components/blocks/data-table-01, installs its uses and adds TanStack Table", async () => {
    const server = await registry(await withUses("data-table-01"));
    const dir = await setUp(["@tanstack/react-table", "@tanstack/react-virtual"]);
    const run = await kolam(["add", "data-table-01"], {
      cwd: dir,
      env: { KOLAM_REGISTRY_URL: server.url },
    });
    expect(run.exitCode, run.stdout + run.stderr).toBe(0);
    const block = path.join(dir, "src/components/blocks/data-table-01");
    expect((await readdir(block)).sort()).toEqual([
      "data-table-01.tsx",
      "sample-data-large.ts",
      "sample-data.ts",
    ]);
    const source = await readFile(path.join(block, "data-table-01.tsx"), "utf8");
    expect(source).toMatch(/from "@\/components\/ui\/data-table";/);
    expect(source).toMatch(/from "@\/lib\/csv";/);
    for (const used of [
      "data-table",
      "table",
      "checkbox",
      "drawer",
      "alert-dialog",
      "pagination",
    ]) {
      expect(await exists(path.join(dir, "src/components/ui", `${used}.tsx`)), used).toBe(true);
    }
    expect(await exists(path.join(dir, "src/lib/csv.ts"))).toBe(true);
    expect(run.installs.join(" ")).toContain("@tanstack/react-table");
  }, 120_000);
});

describe("US-DATA-09 kolam add charts-01", () => {
  it("installs the block and its uses, and adds recharts and @kolamui/motion", async () => {
    const server = await registry(await withUses("charts-01"));
    const dir = await setUp(["recharts", "@kolamui/motion"]);
    const run = await kolam(["add", "charts-01"], {
      cwd: dir,
      env: { KOLAM_REGISTRY_URL: server.url },
    });
    expect(run.exitCode, run.stdout + run.stderr).toBe(0);
    const block = path.join(dir, "src/components/blocks/charts-01");
    expect((await readdir(block)).sort()).toEqual(["charts-01.tsx", "sample-data.ts"]);
    for (const used of ["chart", "stat-card", "bar-list", "card", "segmented-control", "table"]) {
      expect(await exists(path.join(dir, "src/components/ui", `${used}.tsx`)), used).toBe(true);
    }
    const installs = run.installs.join(" ");
    expect(installs).toContain("recharts");
    expect(installs).toContain("@kolamui/motion");
  }, 120_000);
});

describe("US-DATA-31 chart example blocks", () => {
  it("installs a chart example with its data file and the items it uses", async () => {
    const server = await registry(await withUses("chart-radar-grid"));
    const dir = await setUp(["recharts"]);
    const run = await kolam(["add", "chart-radar-grid"], {
      cwd: dir,
      env: { KOLAM_REGISTRY_URL: server.url },
    });
    expect(run.exitCode, run.stdout + run.stderr).toBe(0);
    const block = path.join(dir, "src/components/blocks/chart-radar-grid");
    expect((await readdir(block)).sort()).toEqual(["chart-radar-grid.tsx", "data.ts"]);
    const code = await readFile(path.join(block, "chart-radar-grid.tsx"), "utf8");
    expect(code).toContain('from "@/components/ui/chart"');
    expect(code).not.toContain("../../src/");
    for (const used of ["chart", "card", "segmented-control", "dropdown-menu"]) {
      expect(await exists(path.join(dir, "src/components/ui", `${used}.tsx`)), used).toBe(true);
    }
    expect(run.installs.join(" ")).toContain("recharts");
  }, 120_000);

  it("lists every chart example in kolam search chart", async () => {
    const charts = manifest.items.filter((item) => item.name.startsWith("chart-"));
    expect(charts).toHaveLength(31);
    const items: TestItem[] = charts.map((item) => ({
      name: item.name,
      kind: item.kind as TestItem["kind"],
      version: item.version,
      status: item.status,
      files: {},
    }));
    const server = await registry(items);
    const run = await kolam(["search", "chart", "--limit", "40"], {
      cwd: await project("next-app"),
      env: { KOLAM_REGISTRY_URL: server.url },
    });
    for (const item of charts) {
      expect(run.stdout).toContain(`npx kolamui add ${item.name}`);
    }
  }, 120_000);
});
