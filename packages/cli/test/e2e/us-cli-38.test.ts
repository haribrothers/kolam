import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { kolamJson } from "@kolamui/schema";
import { afterEach, describe, expect, it } from "vitest";
import { kolamItems, shadcnProject } from "./shadcn";
import { cleanup, kolam, readJson, registry } from "./support";

afterEach(cleanup);

async function migrate(prepare?: (dir: string) => Promise<void>) {
  const server = await registry(kolamItems());
  const dir = await shadcnProject();
  await prepare?.(dir);
  const run = await kolam(["migrate", "from-shadcn", "--yes"], {
    cwd: dir,
    env: { KOLAM_REGISTRY_URL: server.url },
  });
  return { dir, run };
}

describe("US-CLI-38", () => {
  it("writes kolam.json from components.json with a local theme and no baseColor or tsx", async () => {
    const { dir, run } = await migrate();
    expect(run.exitCode).toBe(0);
    const config = await readJson(path.join(dir, "kolam.json"));
    expect(config).toEqual({
      $schema: "https://kolamui.com/schema.json",
      kolam: expect.stringMatching(/^\d+\.\d+\.\d+/),
      primitives: "radix",
      rsc: true,
      tailwind: { css: "app/globals.css" },
      theme: "local:shadcn",
      iconLibrary: "lucide",
      aliases: {
        components: "@/components",
        ui: "@/components/ui",
        lib: "@/lib",
        hooks: "@/hooks",
      },
    });
    expect(kolamJson.safeParse(config).success).toBe(true);
    const doctor = await kolam(["doctor"], { cwd: dir });
    expect(doctor.stdout).not.toContain("kolam.json isn't valid");
  });

  it("picks base-ui primitives when the project uses Base UI", async () => {
    const { dir } = await migrate(async (project) => {
      const file = path.join(project, "components.json");
      await writeFile(file, JSON.stringify({ ...(await readJson(file)), style: "base-vega" }));
    });
    expect((await readJson(path.join(dir, "kolam.json"))).primitives).toBe("base-ui");
  });

  it("maps each CSS variable to its Kolam token in OKLCH and comments out the old block", async () => {
    const { dir } = await migrate();
    const css = await readFile(path.join(dir, "app/globals.css"), "utf8");
    expect(css).toContain("/* kolam:theme local:shadcn */");
    expect(css).toContain("  --surface: oklch(1 0 0);");
    expect(css).toContain("  --danger: oklch(0.577 0.245 27.325);");
    expect(css).toContain("  --hover: oklch(0.97 0 0);");
    expect(css).toContain("  --k-radius-md: 10px;");
    expect(css).toContain(
      "/* kolam:migrate remove (shadcn/ui theme, replaced by the kolam:theme block)\n:root {\n  --radius: 0.625rem;",
    );
  });

  it("keeps variables with no Kolam token and lists them in the report", async () => {
    const { dir } = await migrate();
    const css = await readFile(path.join(dir, "app/globals.css"), "utf8");
    expect(css).toMatch(
      /\/\* kolam:migrate shadcn[^\n]*\n:root \{\n[^}]*--brand-glow: oklch\(0\.82 0\.16 75\);/,
    );
    const report = await readFile(path.join(dir, "kolam-migration.md"), "utf8");
    expect(report).toContain("Kept as they were (Kolam has no token for them):");
    expect(report).toContain("- `--brand-glow`");
  });

  it("warns about text pairs below 4.5:1 and still exits 0", async () => {
    const { run } = await migrate();
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain(
      "! --muted-foreground on --muted is 4.3:1 in light mode, below 4.5:1",
    );
  });

  it("moves .dark values under data-mode dark and adds theme-provider for next-themes", async () => {
    const { dir } = await migrate();
    const css = await readFile(path.join(dir, "app/globals.css"), "utf8");
    const dark = css.slice(css.indexOf(':where([data-mode="dark"]) {'));
    expect(dark.slice(0, dark.indexOf("}"))).toContain("--background: oklch(0.145 0 0);");
    expect(css).toMatch(/\[data-mode="dark"\] \{\n[^}]*--brand-glow: oklch\(0\.7 0\.15 75\);/);
    // The only .dark block left is the old one, inside its removal comment.
    expect(css.match(/^\.dark \{/gm)).toHaveLength(1);
    expect(css).toMatch(/kolam:migrate remove[^\n]*\n\.dark \{/);
    expect((await readJson(path.join(dir, "kolam.lock"))).items["theme-provider"]).toBeDefined();
    expect(await readFile(path.join(dir, "app/layout.tsx"), "utf8")).toContain(
      'attribute="data-mode"',
    );
  });

  it("doesn't add theme-provider without next-themes", async () => {
    const { dir } = await migrate(async (project) => {
      const file = path.join(project, "package.json");
      const pkg = await readJson(file);
      delete pkg.dependencies["next-themes"];
      await writeFile(file, JSON.stringify(pkg));
    });
    expect((await readJson(path.join(dir, "kolam.lock"))).items["theme-provider"]).toBeUndefined();
  });
});
