import { readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { button, installed, v140 } from "./merge-fixtures";
import { cleanup, kolam, project, readJson, registry, type TestItem } from "./support";

afterEach(cleanup);

const exists = (file: string) =>
  stat(file).then(
    () => true,
    () => false,
  );

const items: TestItem[] = [
  {
    name: "button",
    packages: ["clsx"],
    files: { "registry/ui/button.tsx": "export const b = 1;\n" },
  },
  {
    name: "dialog",
    uses: ["button"],
    packages: ["clsx", "date-fns"],
    files: { "registry/ui/dialog.tsx": "export const d = 1;\n" },
  },
];

async function withDialog() {
  const server = await registry(items);
  const dir = await project("next-app");
  await writeFile(
    path.join(dir, "kolam.json"),
    JSON.stringify({ tailwind: { css: "src/app/globals.css" } }),
  );
  const env = { KOLAM_REGISTRY_URL: server.url };
  await kolam(["add", "dialog"], { cwd: dir, env });
  return { server, dir, env };
}

describe("kolam remove", () => {
  it("backs up and deletes an item nobody uses, and drops it from the lock", async () => {
    const { dir } = await withDialog();
    const run = await kolam(["remove", "dialog", "--yes"], { cwd: dir });
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain("✔ Removed dialog · undo with kolam restore");
    expect(run.stdout).toContain("No longer needed by Kolam items: date-fns");
    expect(await exists(path.join(dir, "src/components/ui/dialog.tsx"))).toBe(false);
    expect((await readJson(path.join(dir, "kolam.lock"))).items.dialog).toBeUndefined();
    const restored = await kolam(["restore"], { cwd: dir });
    expect(restored.exitCode).toBe(0);
    expect(await exists(path.join(dir, "src/components/ui/dialog.tsx"))).toBe(true);
  });

  it("refuses an item another installed item uses", async () => {
    const { dir } = await withDialog();
    const run = await kolam(["remove", "button", "--yes"], { cwd: dir });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain("button is used by dialog. Remove dialog first, or keep button.");
  });

  it("needs --yes when it can't ask, marks edited files, and changes nothing with --dry-run", async () => {
    const { dir } = await withDialog();
    await writeFile(path.join(dir, "src/components/ui/dialog.tsx"), "// mine\n");
    const refused = await kolam(["remove", "dialog"], { cwd: dir });
    expect(refused.exitCode).toBe(1);
    expect(refused.stdout).toContain("Pass --yes to remove without asking.");
    const dry = await kolam(["remove", "dialog", "--dry-run"], { cwd: dir });
    expect(dry.stdout).toContain("src/components/ui/dialog.tsx  edited");
    expect(await readFile(path.join(dir, "src/components/ui/dialog.tsx"), "utf8")).toBe(
      "// mine\n",
    );
  });

  it("says when an item isn't installed", async () => {
    const { dir } = await withDialog();
    const run = await kolam(["remove", "card", "--yes"], { cwd: dir });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain("card isn't installed in this project.");
  });
});

describe("kolam list", () => {
  it("lists items with version, registry, status, edits and newer versions", async () => {
    const p = await installed();
    await p.edit('brand = "none"', 'brand = "acme"');
    await p.server.publish([button("1.4.0", v140())]);
    const run = await kolam(["list"], { cwd: p.dir, env: p.env });
    expect(run.stdout).toContain("button 1.3.0 · kolam · stable · edited → 1.4.0 available");
    const json = JSON.parse((await kolam(["list", "--json"], { cwd: p.dir, env: p.env })).stdout);
    expect(json.result.items).toEqual([
      {
        name: "button",
        registry: "kolam",
        version: "1.3.0",
        latest: "1.4.0",
        status: "stable",
        edited: true,
      },
    ]);
  });

  it("says when nothing is installed", async () => {
    const dir = await project("next-app");
    await writeFile(
      path.join(dir, "kolam.json"),
      JSON.stringify({ tailwind: { css: "src/app/globals.css" } }),
    );
    const run = await kolam(["list"], { cwd: dir });
    expect(run.stdout.trim()).toBe("No Kolam items installed yet. Add one: npx kolamui add button");
  });

  it("warns once when the registry can't be reached", async () => {
    const p = await installed();
    const run = await kolam(["list"], {
      cwd: p.dir,
      env: { KOLAM_REGISTRY_URL: "http://127.0.0.1:9/r" },
    });
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain("! Couldn’t reach the registry at http://127.0.0.1:9/r.");
  });
});
