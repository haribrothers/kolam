import { writeFile } from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { button, installed, v140 } from "./merge-fixtures";
import { cleanup, kolam, project, readJson, registry } from "./support";

afterEach(cleanup);

describe("kolam diff and kolam update", () => {
  it("shows each hunk's outcome for an item", async () => {
    const p = await installed();
    await p.edit('variant = "default"', 'variant = "mine"');
    await p.edit('brand = "none"', 'brand = "acme"');
    await p.server.publish([button("1.4.0", v140())]);
    const run = await kolam(["diff", "button"], { cwd: p.dir, env: p.env });
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain("button.tsx yours ← 1.3.0 → Kolam 1.4.0");
    expect(run.stdout).toContain("✔ Variants: only in yours, kept");
    expect(run.stdout).toContain("✔ Sizes: only in Kolam, will be added");
  });

  it("names another registry instead of Kolam", async () => {
    const acme = await registry([
      {
        ...button("1.1.0", "export const a = 1;\n"),
        name: "data-card",
        meta: undefined,
        files: { "registry/ui/data-card.tsx": "export const a = 1;\n" },
      },
    ]);
    const dir = await project("next-app");
    await writeFile(
      path.join(dir, "kolam.json"),
      JSON.stringify({
        tailwind: { css: "src/app/globals.css" },
        registries: { "@acme": `${acme.url}/{name}.json` },
      }),
    );
    await kolam(["add", "@acme/data-card"], { cwd: dir });
    await acme.publish([
      {
        name: "data-card",
        version: "1.2.0",
        files: { "registry/ui/data-card.tsx": "export const a = 2;\n" },
      },
    ]);
    const run = await kolam(["diff", "@acme/data-card"], { cwd: dir });
    expect(run.stdout).toContain("data-card.tsx yours ← 1.1.0 → @acme 1.2.0");
  });

  it("lists items with newer versions, says when all are current, and fails with --exit-code", async () => {
    const p = await installed();
    const current = await kolam(["diff"], { cwd: p.dir, env: p.env });
    expect(current.stdout.trim().split("\n").pop()).toBe("All installed items are up to date.");
    expect(current.exitCode).toBe(0);
    await p.server.publish([button("1.4.0", v140())]);
    const listed = await kolam(["diff"], { cwd: p.dir, env: p.env });
    expect(listed.stdout).toContain("button 1.3.0 → 1.4.0");
    expect(listed.exitCode).toBe(0);
    expect((await kolam(["diff", "--exit-code"], { cwd: p.dir, env: p.env })).exitCode).toBe(1);
  });

  it("prints the hunks as JSON", async () => {
    const p = await installed();
    await p.server.publish([button("1.4.0", v140())]);
    const run = await kolam(["diff", "button", "--json"], { cwd: p.dir, env: p.env });
    expect(JSON.parse(run.stdout).result.items).toEqual([
      { name: "button", registry: "kolam", installed: "1.3.0", latest: "1.4.0", hunks: [] },
    ]);
  });

  it("updates with the same merge and says what it kept", async () => {
    const p = await installed();
    await p.edit('brand = "none"', 'brand = "acme"');
    await p.server.publish([button("1.4.0", v140())]);
    const run = await kolam(["update", "button"], { cwd: p.dir, env: p.env });
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain("✔ Updated button.tsx to 1.4.0. Your Variants is kept.");
    expect(run.stdout).toContain("Backup in .kolam/backup · undo with kolam restore button");
    expect((await readJson(path.join(p.dir, "kolam.lock"))).items.button.version).toBe("1.4.0");
  });

  it("updates every installed item when no name is given", async () => {
    const p = await installed();
    await p.server.publish([button("1.4.0", v140())]);
    const run = await kolam(["update"], { cwd: p.dir, env: p.env });
    expect(run.exitCode).toBe(0);
    expect(await p.read()).toBe(v140());
  });
});
