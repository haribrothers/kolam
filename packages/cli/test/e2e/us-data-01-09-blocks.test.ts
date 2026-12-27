import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { buildSourceItems, setUp, sourceItems, withUses } from "./source-items";
import { cleanup, kolam, project, registry, type TestItem } from "./support";

afterEach(cleanup);

buildSourceItems();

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
    const charts = sourceItems().filter((item) => item.name.startsWith("chart-"));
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
