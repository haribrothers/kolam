import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, kolam, project, readJson, registry, type TestItem } from "./support";

afterEach(cleanup);

const both = (name: string): TestItem => ({
  name,
  primitives: ["base-ui", "radix"],
  files: { [`registry/ui/${name}.tsx`]: `export const ${name.replace(/-/g, "_")} = "base";\n` },
  radixFiles: {
    [`registry/radix/${name}.tsx`]: `export const ${name.replace(/-/g, "_")} = "radix";\n`,
  },
});
const items: TestItem[] = [
  both("select"),
  both("tabs"),
  both("dialog"),
  {
    name: "date-range-picker",
    primitives: ["base-ui"],
    files: { "registry/ui/date-range-picker.tsx": "export const d = 1;\n" },
  },
];

describe("kolam migrate primitives", () => {
  it("rewrites unedited items, skips edited ones, keeps Base UI-only ones and can be restored", async () => {
    const server = await registry(items);
    const dir = await project("next-app");
    await writeFile(
      path.join(dir, "kolam.json"),
      JSON.stringify({ tailwind: { css: "src/app/globals.css" } }),
    );
    const env = { KOLAM_REGISTRY_URL: server.url };
    await kolam(["add", "select", "tabs", "dialog", "date-range-picker"], { cwd: dir, env });
    await writeFile(path.join(dir, "src/components/ui/dialog.tsx"), "// mine\n");

    const run = await kolam(["migrate", "primitives", "--to", "radix"], { cwd: dir, env });
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain("✔ Rewrote 2 components to Radix");
    expect(run.stdout).toContain("! 1 component has local changes and were skipped:");
    expect(run.stdout).toContain("  src/components/ui/dialog.tsx");
    expect(run.stdout).toContain("! date-range-picker has no Radix version. Kept on Base UI.");
    expect(run.stdout).toContain('Updated kolam.json → "primitives": "radix"');
    expect(await readFile(path.join(dir, "src/components/ui/select.tsx"), "utf8")).toContain(
      '"radix"',
    );
    expect((await readJson(path.join(dir, "kolam.json"))).primitives).toBe("radix");
    expect((await readJson(path.join(dir, "kolam.lock"))).items.select.primitives).toBe("radix");

    const { readdir } = await import("node:fs/promises");
    const backups = (await readdir(path.join(dir, ".kolam/backup"))).sort();
    const restored = await kolam(["restore", backups[backups.length - 1] as string], { cwd: dir });
    expect(restored.exitCode).toBe(0);
    expect(await readFile(path.join(dir, "src/components/ui/select.tsx"), "utf8")).toContain(
      '"base"',
    );
    expect((await readJson(path.join(dir, "kolam.json"))).primitives).toBeUndefined();
  });

  it("names the project's own files that pass render, not Kolam's", async () => {
    const server = await registry([
      both("select"),
      {
        name: "hero",
        files: { "registry/ui/hero.tsx": "export const hero = <Button render={<a />} />;\n" },
      },
    ]);
    const dir = await project("next-app");
    await writeFile(
      path.join(dir, "kolam.json"),
      JSON.stringify({ tailwind: { css: "src/app/globals.css" } }),
    );
    const env = { KOLAM_REGISTRY_URL: server.url };
    await kolam(["add", "select", "hero"], { cwd: dir, env });
    const own = "src/app/own.tsx";
    await writeFile(path.join(dir, own), "export const own = <DialogTrigger render={<a />} />;\n");

    const run = await kolam(["migrate", "primitives", "--to", "radix"], { cwd: dir, env });
    expect(run.stdout).toContain(`change them by hand: ${own}`);
    expect(run.stdout).not.toContain("hero.tsx");
  });
});
