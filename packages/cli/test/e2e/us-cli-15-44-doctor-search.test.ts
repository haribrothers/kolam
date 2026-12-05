import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { button, installed, v140 } from "./merge-fixtures";
import { cleanup, kolam, project, readJson, registry, type TestItem } from "./support";

afterEach(cleanup);

describe("kolam doctor", () => {
  it("checks a healthy project and changes nothing", async () => {
    const dir = await project("next-app");
    await kolam(["init", "--yes", "--no-ai"], { cwd: dir });
    const before = await readFile(path.join(dir, "kolam.json"), "utf8");
    const run = await kolam(["doctor"], {
      cwd: dir,
      env: { KOLAM_REGISTRY_URL: "http://127.0.0.1:9/r" },
    });
    expect(run.stdout).toContain("✔ kolam.json matches the schema");
    expect(run.stdout).toContain("✔ aliases match tsconfig.json paths");
    expect(run.exitCode).toBe(0);
    expect(await readFile(path.join(dir, "kolam.json"), "utf8")).toBe(before);
  });

  it("names edited and plain items that are behind", async () => {
    const p = await installed();
    await p.server.publish([button("1.4.0", v140())]);
    const plain = await kolam(["doctor"], { cwd: p.dir, env: p.env });
    expect(plain.stdout).toContain("! button 1.3.0 → 1.4.0 → npx kolamui add button");
    expect(plain.stdout).toContain("✔ 1 component installed, 0 up to date");
    await p.edit('brand = "none"', 'brand = "acme"');
    const edited = await kolam(["doctor"], { cwd: p.dir, env: p.env });
    expect(edited.stdout).toContain(
      "! button has local edits and 1.4.0 is available → npx kolamui add button",
    );
    expect(edited.exitCode).toBe(0);
    expect((await kolam(["doctor", "--strict"], { cwd: p.dir, env: p.env })).exitCode).toBe(1);
  });

  it("asks for a token when a scoped registry answers 401", async () => {
    const acme = await registry(
      [{ name: "card", files: { "registry/ui/card.tsx": "export const c = 1;\n" } }],
      { token: "t" },
    );
    const dir = await project("next-app");
    await writeFile(
      path.join(dir, "kolam.json"),
      JSON.stringify({
        kolam: "0.0.0",
        tailwind: { css: "src/app/globals.css" },
        registries: { "@acme": `${acme.url}/{name}.json` },
      }),
    );
    const run = await kolam(["doctor"], {
      cwd: dir,
      env: { KOLAM_REGISTRY_URL: "http://127.0.0.1:9/r" },
    });
    expect(run.stdout).toContain(
      `✖ registries.@acme returned 401 → add a headers entry with ${"$"}{ACME_TOKEN}`,
    );
    expect(run.exitCode).toBe(1);
  });

  it("adds a missing kolam version only with --fix, and reports a missing theme block", async () => {
    const dir = await project("next-app");
    await writeFile(
      path.join(dir, "kolam.json"),
      JSON.stringify({ tailwind: { css: "src/app/globals.css" } }),
    );
    const warned = await kolam(["doctor"], {
      cwd: dir,
      env: { KOLAM_REGISTRY_URL: "http://127.0.0.1:9/r" },
    });
    expect(warned.stdout).toContain(
      "! kolam.json has no kolam version. Run npx kolamui doctor --fix to add it.",
    );
    expect(warned.stdout).toContain(
      "The theme block is missing from src/app/globals.css. Put it back with npx kolamui theme add kolam",
    );
    await kolam(["doctor", "--fix"], {
      cwd: dir,
      env: { KOLAM_REGISTRY_URL: "http://127.0.0.1:9/r" },
    });
    expect(Object.keys(await readJson(path.join(dir, "kolam.json")))).toEqual([
      "tailwind",
      "kolam",
    ]);
  });

  it("warns when kolam.json was written two minors back", async () => {
    const dir = await project("next-app");
    await kolam(["init", "--yes", "--no-ai"], { cwd: dir });
    const config = await readJson(path.join(dir, "kolam.json"));
    const { version } = await readJson(
      fileURLToPath(new URL("../../package.json", import.meta.url)),
    );
    const [major, minor] = version.split(".").map(Number);
    config.kolam = `${major}.${Math.max(0, minor - 2)}.0`;
    if (minor < 2) return;
    await writeFile(path.join(dir, "kolam.json"), JSON.stringify(config));
    const run = await kolam(["doctor"], {
      cwd: dir,
      env: { KOLAM_REGISTRY_URL: "http://127.0.0.1:9/r" },
    });
    expect(run.stdout).toContain(
      `! kolam.json was written by kolam ${config.kolam}; you are running ${version}.`,
    );
  });
});

const catalogue: TestItem[] = [
  { name: "date-picker", files: { "registry/ui/date-picker.tsx": "export const a = 1;\n" } },
  { name: "calendar", files: { "registry/ui/calendar.tsx": "export const a = 1;\n" } },
  {
    name: "old-date",
    status: "deprecated",
    files: { "registry/ui/old-date.tsx": "export const a = 1;\n" },
  },
  {
    name: "kanban-01",
    version: "0.4.0",
    status: "preview",
    files: { "registry/ui/kanban-01.tsx": "export const a = 1;\n" },
  },
];

describe("kolam search", () => {
  it("lists matches with kind and install command, names first, deprecated only with --all", async () => {
    const server = await registry(catalogue);
    const run = await kolam(["search", "date"], {
      cwd: await project("next-app"),
      env: { KOLAM_REGISTRY_URL: server.url },
    });
    const lines = run.stdout.split("\n").filter((l) => l.includes("npx kolamui add"));
    expect(lines[0]).toBe("date-picker · component · date-picker · npx kolamui add date-picker");
    expect(run.stdout).not.toContain("old-date");
    const all = await kolam(["search", "date", "--all"], {
      cwd: await project("next-app"),
      env: { KOLAM_REGISTRY_URL: server.url },
    });
    expect(all.stdout).toContain("old-date");
  });

  it("marks previews, filters by kind, limits results and says when nothing matches", async () => {
    const server = await registry(catalogue);
    const env = { KOLAM_REGISTRY_URL: server.url };
    const dir = await project("next-app");
    expect((await kolam(["search", "kanban"], { cwd: dir, env })).stdout).toContain("· Preview");
    expect((await kolam(["search", "a", "--kind", "block"], { cwd: dir, env })).stdout).toContain(
      'No items match "a".',
    );
    expect((await kolam(["search", "a", "--limit", "1"], { cwd: dir, env })).stdout).toMatch(
      /Showing 1 of \d+\. Narrow your search or use --limit\./,
    );
    expect((await kolam(["search", "zebra"], { cwd: dir, env })).stdout.trim()).toBe(
      'No items match "zebra".',
    );
  });

  it("keeps the other registries' results when one can't be reached", async () => {
    const acme = await registry(catalogue);
    const dir = await project("next-app");
    await writeFile(
      path.join(dir, "kolam.json"),
      JSON.stringify({
        tailwind: { css: "src/app/globals.css" },
        registries: { "@acme": `${acme.url}/{name}.json` },
      }),
    );
    const run = await kolam(["search", "calendar"], {
      cwd: dir,
      env: { KOLAM_REGISTRY_URL: "http://127.0.0.1:9/r" },
    });
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain("! Couldn’t reach the registry at http://127.0.0.1:9/r.");
    expect(run.stdout).toContain("@acme/calendar · component");
  });
});
