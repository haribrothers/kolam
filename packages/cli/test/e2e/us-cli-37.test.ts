import { readFile } from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { exists, kolamItems, newestBackup, shadcnProject, snapshot } from "./shadcn";
import { cleanup, kolam, readJson, registry } from "./support";

afterEach(cleanup);

async function migrate(args: string[]) {
  const server = await registry(kolamItems());
  const dir = await shadcnProject({ git: true });
  const before = await snapshot(dir);
  const run = await kolam(["migrate", "from-shadcn", ...args], {
    cwd: dir,
    env: { KOLAM_REGISTRY_URL: server.url },
  });
  return { dir, before, run, server };
}

describe("US-CLI-37", () => {
  it("takes the defaults under --yes: Replace unchanged files, Keep edited ones and ones to review", async () => {
    const { dir, before, run } = await migrate(["--yes", "--json"]);
    expect(run.exitCode).toBe(0);
    const { result } = JSON.parse(run.stdout);
    expect(result.components).toEqual([
      { file: "components/ui/button.tsx", kolam: "button", action: "replace" },
      { file: "components/ui/card.tsx", kolam: "card", action: "keep" },
      { file: "components/ui/dialog.tsx", kolam: "dialog", action: "replace" },
      { file: "components/ui/input.tsx", kolam: "input", action: "keep" },
      { file: "components/ui/label.tsx", kolam: "label", action: "replace" },
      { file: "components/ui/sheet.tsx", kolam: "drawer", action: "keep" },
      { file: "components/ui/sonner.tsx", kolam: "toast", action: "replace" },
    ]);
    const after = await snapshot(dir);
    for (const kept of ["card", "input", "sheet"]) {
      expect(after[`components/ui/${kept}.tsx`]).toBe(before[`components/ui/${kept}.tsx`]);
    }
    expect(after["components/ui/button.tsx"]).toContain("export function Button(");
  });

  it("Replace backs the old file up, installs the Kolam item under its own name and removes the old one", async () => {
    const { dir, before, run } = await migrate(["--yes", "--replace", "sheet"]);
    expect(run.exitCode).toBe(0);
    const backup = path.join(dir, ".kolam/backup", await newestBackup(dir));
    for (const file of [
      "components/ui/sheet.tsx",
      "components/ui/sonner.tsx",
      "components/ui/button.tsx",
    ]) {
      expect(await readFile(path.join(backup, file), "utf8")).toBe(before[file]);
    }
    expect(await exists(path.join(dir, "components/ui/sheet.tsx"))).toBe(false);
    expect(await exists(path.join(dir, "components/ui/sonner.tsx"))).toBe(false);
    expect(await readFile(path.join(dir, "components/ui/drawer.tsx"), "utf8")).toContain(
      "export function Drawer(",
    );
    expect(await readFile(path.join(dir, "components/ui/toast.tsx"), "utf8")).toContain(
      "export function Toaster(",
    );
    // Same name, same path.
    expect(await readFile(path.join(dir, "components/ui/button.tsx"), "utf8")).toContain(
      "export function Button(",
    );
    const manifest = await readJson(path.join(backup, "manifest.json"));
    expect(manifest.deleted).toEqual(["components/ui/sheet.tsx", "components/ui/sonner.tsx"]);
  });

  it("Keep mine leaves the file untouched, out of kolam.lock, and lists it as unmanaged", async () => {
    const { dir, before, run } = await migrate(["--yes", "--keep", "button"]);
    expect(run.exitCode).toBe(0);
    expect(await readFile(path.join(dir, "components/ui/button.tsx"), "utf8")).toBe(
      before["components/ui/button.tsx"],
    );
    const lock = await readJson(path.join(dir, "kolam.lock"));
    expect(lock.items.button).toBeUndefined();
    expect(Object.keys(lock.items)).toContain("dialog");
    const report = await readFile(path.join(dir, "kolam-migration.md"), "utf8");
    expect(report).toContain("## Kept\n\nYour own code, unmanaged");
    expect(report).toContain(
      "- `components/ui/button.tsx` (Kolam has `button`; you chose to keep it)",
    );
    // dialog uses button, which stays the person's own file.
    expect(run.stdout).toContain(
      "! button wasn't installed: components/ui/button.tsx is your own file.",
    );
  });

  it("can't ask without a terminal, so it needs --yes or the components named", async () => {
    const { dir, before, run } = await migrate([]);
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain(
      "✖ This run can't ask questions. Pass --yes to take the defaults, or name components with --replace and --keep.",
    );
    expect(await snapshot(dir)).toEqual(before);
    const named = await kolam(
      [
        "migrate",
        "from-shadcn",
        "--replace",
        "button,dialog,label,sonner",
        "--keep",
        "card,input,sheet",
        "--json",
      ],
      { cwd: dir, env: { KOLAM_REGISTRY_URL: (await registry(kolamItems())).url } },
    );
    expect(named.exitCode).toBe(0);
  });

  it("leaves components from other registries as the developer's own code", async () => {
    const { dir, before, run } = await migrate(["--yes"]);
    expect(run.stdout).toContain("Not from shadcn/ui — left as is · 1\n  shimmer-button.tsx");
    expect(await readFile(path.join(dir, "components/ui/shimmer-button.tsx"), "utf8")).toBe(
      before["components/ui/shimmer-button.tsx"],
    );
    const report = await readFile(path.join(dir, "kolam-migration.md"), "utf8");
    expect(report).toContain(
      "## Not from shadcn/ui — left as is\n\n- `components/ui/shimmer-button.tsx`",
    );
  });
});
