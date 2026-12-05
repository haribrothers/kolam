import { readFile } from "node:fs/promises";
import path from "node:path";
import { integrity } from "@kolamui/registry";
import { afterEach, describe, expect, it } from "vitest";
import { exists, kolamItems, newestBackup, shadcnProject, snapshot } from "./shadcn";
import { cleanup, kolam, readJson, registry } from "./support";

afterEach(cleanup);

async function migrate(args: string[] = [], installExit?: number) {
  const server = await registry(kolamItems());
  const dir = await shadcnProject({ git: true });
  const before = await snapshot(dir);
  const env = { KOLAM_REGISTRY_URL: server.url };
  const run = await kolam(["migrate", "from-shadcn", "--yes", "--replace", "sheet", ...args], {
    cwd: dir,
    env,
    ...(installExit === undefined ? {} : { installExit }),
  });
  return { dir, before, run, server, env };
}

describe("US-CLI-39", () => {
  it("rewrites imports of renamed components across the project, keeping the formatting", async () => {
    const { dir, before, run } = await migrate();
    expect(run.exitCode).toBe(0);
    const after = await snapshot(dir);
    const rename = (text: string) =>
      text
        .replace(/@\/components\/ui\/sheet"/g, '@/components/ui/drawer"')
        .replace(/"\.\/ui\/sheet"/g, '"./ui/drawer"')
        .replace(/\bSheet(Trigger|Content|Header|Title|Description)?\b/g, "Drawer$1");
    expect(after["app/page.tsx"]).toBe(
      rename(before["app/page.tsx"] as string).replace(
        'from "sonner"',
        'from "@/components/ui/toast"',
      ),
    );
    expect(after["components/settings-sheet.tsx"]).toBe(
      rename(before["components/settings-sheet.tsx"] as string),
    );
    expect(after["app/layout.tsx"]).toContain('import { Toaster } from "@/components/ui/toast"');
    for (const [file, text] of Object.entries(after)) {
      if (/\.[jt]sx?$/.test(file)) expect(text, file).not.toMatch(/ui\/(sheet|sonner)["']/);
    }
  });

  it("records every replaced item with its version and file hashes, and writes the report", async () => {
    const { dir } = await migrate();
    const lock = await readJson(path.join(dir, "kolam.lock"));
    expect(Object.keys(lock.items).sort()).toEqual([
      "button",
      "dialog",
      "drawer",
      "label",
      "theme-provider",
      "toast",
    ]);
    for (const item of Object.values(lock.items) as {
      version: string;
      files: Record<string, string>;
    }[]) {
      expect(item.version).toBe("1.4.0");
      for (const [file, hash] of Object.entries(item.files)) {
        expect(hash).toBe(integrity(await readFile(path.join(dir, file))));
      }
    }
    const report = await readFile(path.join(dir, "kolam-migration.md"), "utf8");
    expect(report).toContain("## Replaced");
    expect(report).toContain(
      "- `components/ui/sheet.tsx` → `drawer` 1.4.0, now `components/ui/drawer.tsx`",
    );
    expect(report).toContain("## Kept");
    expect(report).toContain(
      "- `components/ui/card.tsx` (Kolam has `card`; edited, kept as yours)",
    );
    expect(report).toContain("## No Kolam match\n\n- `components/ui/form.tsx`");
    expect(report).toContain("## Warnings");
    expect(report).toContain("Sheet side has no Drawer prop");
    expect(report).toContain("## npm packages you can remove");
    expect(report).toContain("- `sonner`");
    expect(report).toContain("## Next steps");
    expect(report).toContain("Blocks aren't converted yet.");
  });

  it("suggests a typecheck or build and kolam doctor", async () => {
    const { run } = await migrate();
    expect(run.stdout).toContain("Next: npm run typecheck or npm run build, then kolam doctor.");
  });

  it("kolam restore <timestamp> puts every file back and removes the kolam.lock it made", async () => {
    const { dir, before, run } = await migrate();
    expect(run.exitCode).toBe(0);
    const timestamp = await newestBackup(dir);
    expect(run.stdout).toContain(`Undo it all with kolam restore ${timestamp}`);
    const restored = await kolam(["restore", timestamp], { cwd: dir });
    expect(restored.exitCode).toBe(0);
    expect(await snapshot(dir)).toEqual(before);
    expect(await exists(path.join(dir, "kolam.lock"))).toBe(false);
    expect(await exists(path.join(dir, "kolam.json"))).toBe(false);
  });

  it("puts everything back and names the step when it fails part-way", async () => {
    const { dir, before, run } = await migrate([], 1);
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toMatch(
      /✖ The migration stopped while installing npm packages: npm install tailwind-variants failed\. Every file is back as it was\./,
    );
    expect(await snapshot(dir)).toEqual(before);
    expect(await exists(path.join(dir, ".kolam/backup"))).toBe(true);
    const { readdir } = await import("node:fs/promises");
    expect((await readdir(path.join(dir, ".kolam/backup"))).filter((n) => /^\d/.test(n))).toEqual(
      [],
    );
  });

  it("then lets kolam diff compare only the replaced items", async () => {
    const { dir, env, server } = await migrate();
    await server.publish(kolamItems("1.5.0"));
    const diff = await kolam(["diff", "--json"], { cwd: dir, env });
    const names = JSON.parse(diff.stdout)
      .result.items.map((i: { name: string }) => i.name)
      .sort();
    expect(names).toEqual(["button", "dialog", "drawer", "label", "theme-provider", "toast"]);
  });
});
