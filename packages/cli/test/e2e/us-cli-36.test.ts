import { rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { exists, kolamItems, shadcnProject, snapshot } from "./shadcn";
import { cleanup, kolam, readJson, registry } from "./support";

afterEach(cleanup);

const unsupported =
  "Kolam needs TypeScript, React 19 and Tailwind 4. Run kolam doctor to see what’s missing.";

async function setPackage(
  dir: string,
  change: (pkg: Record<string, Record<string, string>>) => void,
) {
  const file = path.join(dir, "package.json");
  const pkg = await readJson(file);
  change(pkg);
  await writeFile(file, JSON.stringify(pkg, null, 2));
}

describe("US-CLI-36", () => {
  it("checks the project and prints the plan: matched, unmatched, CSS variables and files", async () => {
    const dir = await shadcnProject({ git: true });
    const run = await kolam(["migrate", "from-shadcn", "--dry-run"], { cwd: dir });
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain("✔ Next.js 16 (App Router) · React 19 · TypeScript");
    expect(run.stdout).toContain("✔ Tailwind CSS 4.1 in app/globals.css");
    expect(run.stdout).toContain("✔ Import alias @/* → ./* · components in components/ui");
    expect(run.stdout).toContain("✔ Git tree is clean");
    expect(run.stdout).toContain("Matched · 7 components");
    expect(run.stdout).toContain("No Kolam match · 1\n  form.tsx");
    expect(run.stdout).toContain("CSS variables · 25 to map, 8 kept");
    expect(run.stdout).toContain("  --brand-glow");
    expect(run.stdout).toMatch(/Files to edit · \d+\n {2}app\/globals\.css/);
    expect(run.stdout).toContain("  app/page.tsx");
  });

  it("shows each component's Kolam item and whether it has local edits", async () => {
    const dir = await shadcnProject();
    const run = await kolam(["migrate", "from-shadcn", "--dry-run"], { cwd: dir });
    const row = (text: string) => run.stdout.split("\n").find((line) => line.includes(text)) ?? "";
    expect(row("button.tsx →")).toMatch(/button\.tsx → button\s+unchanged$/);
    expect(row("sheet.tsx →")).toMatch(/sheet\.tsx → drawer\s+unchanged · props differ$/);
    expect(row("sonner.tsx →")).toMatch(/sonner\.tsx → toast\s+unchanged$/);
    expect(row("card.tsx →")).toMatch(/card\.tsx → card\s+edited$/);
    expect(row("input.tsx →")).toMatch(/input\.tsx → input\s+unknown$/);

    const json = await kolam(["migrate", "from-shadcn", "--dry-run", "--json"], { cwd: dir });
    const envelope = JSON.parse(json.stdout);
    expect(envelope).toMatchObject({ ok: true, command: "migrate from-shadcn" });
    expect(envelope.result.plan.matched).toContainEqual({
      file: "components/ui/sheet.tsx",
      kolam: "drawer",
      state: "unchanged",
      propsDiffer: true,
      props: "Sheet side has no Drawer prop: a Drawer opens from the bottom.",
      default: "review",
    });
    expect(envelope.result.plan.variables.kept).toContain("--brand-glow");
  });

  it("writes nothing with --dry-run and exits 0, without asking any registry", async () => {
    const server = await registry(kolamItems());
    const dir = await shadcnProject();
    const before = await snapshot(dir);
    const run = await kolam(["migrate", "from-shadcn", "--dry-run"], {
      cwd: dir,
      env: { KOLAM_REGISTRY_URL: server.url },
    });
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain("Dry run. Nothing was written.");
    expect(await snapshot(dir)).toEqual(before);
    expect(await exists(path.join(dir, ".kolam"))).toBe(false);
    expect(server.requests).toEqual([]);
  });

  it("stops on uncommitted changes unless --allow-dirty", async () => {
    const server = await registry(kolamItems());
    const env = { KOLAM_REGISTRY_URL: server.url };
    const dir = await shadcnProject({ git: true });
    await writeFile(path.join(dir, "app/page.tsx"), "export default function Home() {}\n");
    const before = await snapshot(dir);

    const run = await kolam(["migrate", "from-shadcn", "--yes"], { cwd: dir, env });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain(
      "✖ Commit or stash your changes first, so you can review the migration as one diff.",
    );
    const json = await kolam(["migrate", "from-shadcn", "--yes", "--json"], { cwd: dir, env });
    expect(JSON.parse(json.stdout).error.code).toBe("E_DIRTY_TREE");
    expect(await snapshot(dir)).toEqual(before);

    expect((await kolam(["migrate", "from-shadcn", "--dry-run"], { cwd: dir, env })).exitCode).toBe(
      0,
    );
    const allowed = await kolam(["migrate", "from-shadcn", "--yes", "--allow-dirty"], {
      cwd: dir,
      env,
    });
    expect(allowed.exitCode).toBe(0);
    expect(await exists(path.join(dir, "kolam.json"))).toBe(true);
  });

  it("writes nothing when kolam.json already exists", async () => {
    const dir = await shadcnProject();
    await writeFile(path.join(dir, "kolam.json"), "{}\n");
    const before = await snapshot(dir);
    const run = await kolam(["migrate", "from-shadcn"], { cwd: dir });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain(
      "✖ kolam.json already exists. Run kolam doctor to check your setup.",
    );
    const json = await kolam(["migrate", "from-shadcn", "--json"], { cwd: dir });
    expect(JSON.parse(json.stdout).error.code).toBe("E_ALREADY_SET_UP");
    expect(await snapshot(dir)).toEqual(before);
  });

  it("stops on Tailwind 3 and links the upgrade guide", async () => {
    const dir = await shadcnProject();
    await setPackage(dir, (pkg) => {
      (pkg.devDependencies as Record<string, string>).tailwindcss = "^3.4.17";
    });
    const run = await kolam(["migrate", "from-shadcn"], { cwd: dir });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain("✖ Tailwind CSS 3.4 in app/globals.css");
    expect(run.stdout).toContain("https://tailwindcss.com/docs/upgrade-guide");
    expect(run.stdout).toContain(`✖ ${unsupported}`);
    const json = await kolam(["migrate", "from-shadcn", "--json"], { cwd: dir });
    expect(JSON.parse(json.stdout).error).toEqual({
      code: "E_UNSUPPORTED_SETUP",
      message: unsupported,
    });
  });

  it("stops on React 18 with the same message", async () => {
    const dir = await shadcnProject();
    await setPackage(dir, (pkg) => {
      (pkg.dependencies as Record<string, string>).react = "18.3.1";
    });
    const run = await kolam(["migrate", "from-shadcn", "--json"], { cwd: dir });
    expect(run.exitCode).toBe(1);
    expect(JSON.parse(run.stdout).error).toEqual({
      code: "E_UNSUPPORTED_SETUP",
      message: unsupported,
    });
  });

  it("stops on a JavaScript project with the same message", async () => {
    const dir = await shadcnProject();
    await rm(path.join(dir, "tsconfig.json"));
    const run = await kolam(["migrate", "from-shadcn"], { cwd: dir });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain(`✖ ${unsupported}`);
    const json = await kolam(["migrate", "from-shadcn", "--json"], { cwd: dir });
    expect(JSON.parse(json.stdout).error.code).toBe("E_UNSUPPORTED_SETUP");
  });
});
