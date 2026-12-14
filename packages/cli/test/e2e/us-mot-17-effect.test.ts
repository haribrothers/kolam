import { readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { noChromium, registryProject } from "./authoring";
import { cleanup, kolam, project, readJson, registry, type TestItem } from "./support";

afterEach(cleanup);

/** Kolam's own ripple effect and button, as they are in the UI package. */
const ui = (file: string) =>
  readFile(fileURLToPath(new URL(`../../../ui/${file}`, import.meta.url)), "utf8");

const exists = (file: string) =>
  stat(file).then(
    () => true,
    () => false,
  );

const cssPath = "src/app/globals.css";
const buttonPath = "src/components/ui/button.tsx";
const read = (dir: string, file: string) => readFile(path.join(dir, file), "utf8");
const pass = "Pass ripple to ThemeProvider: <ThemeProvider effects={[ripple]}>.";

async function ripple(): Promise<TestItem> {
  return {
    name: "ripple",
    kind: "effect",
    title: "Ripple",
    packages: ["@kolamui/motion"],
    targets: ["button"],
    reducedMotion: "No ripple plays. The button's normal pressed look still shows.",
    files: {
      "registry/effects/ripple.ts": await ui("effects/ripple/ripple.ts"),
      "registry/effects/ripple.css": await ui("effects/ripple/ripple.css"),
    },
  };
}

/** The button as the registry publishes it, and its next version with one more line of code. */
async function button(version: string): Promise<TestItem> {
  const source = await ui("src/button/button.tsx");
  const next = source.replace(
    '    "data-slot": "button",\n',
    '    "data-slot": "button",\n    "data-variant": variant ?? "default",\n',
  );
  if (next === source) throw new Error("the button's data-slot line has moved");
  return {
    name: "button",
    version,
    files: { "registry/ui/button.tsx": version === "1.0.0" ? source : next },
  };
}

async function setUp(items: TestItem[], extra: Record<string, unknown> = {}) {
  const server = await registry(items);
  const dir = await project("next-app");
  await writeFile(
    path.join(dir, "kolam.json"),
    JSON.stringify({ tailwind: { css: cssPath }, rsc: true, ...extra }),
  );
  return { dir, server, env: { KOLAM_REGISTRY_URL: server.url } };
}

describe("US-MOT-17 kolam add ripple", () => {
  it("writes lib/effects/ripple.ts and its CSS, imports the CSS and says how to turn it on", async () => {
    const { dir, env } = await setUp([await ripple()]);
    const before = await read(dir, cssPath);
    const run = await kolam(["add", "ripple"], { cwd: dir, env });
    expect(run.exitCode).toBe(0);
    const lines = run.stdout.trim().split("\n");
    expect(lines).toContain("✔ ripple — 2 files");
    expect(lines).toContain("✔ src/app/globals.css imports ../lib/effects/ripple.css");
    expect(lines.at(-1)).toBe(pass);
    // The project has rsc on, and the file touches the document, so it starts with the directive:
    // that is what lets a server layout hand the effect to ThemeProvider.
    expect(await read(dir, "src/lib/effects/ripple.ts")).toBe(
      `"use client";\n\n${await ui("effects/ripple/ripple.ts")}`,
    );
    expect(await read(dir, "src/lib/effects/ripple.css")).toBe(
      await ui("effects/ripple/ripple.css"),
    );
    expect(await read(dir, cssPath)).toBe(
      before.replace(
        '@import "tailwindcss";\n',
        '@import "tailwindcss";\n@import "../lib/effects/ripple.css";\n',
      ),
    );
    const lock = await readJson(path.join(dir, "kolam.lock"));
    expect(Object.keys(lock.items.ripple.files).sort()).toEqual([
      "src/lib/effects/ripple.css",
      "src/lib/effects/ripple.ts",
    ]);
    expect(run.installs).toEqual([]);
  });

  it("installs @kolamui/motion, where defineEffect comes from, in a project without it", async () => {
    const { dir, env } = await setUp([await ripple()]);
    const manifest = await readJson(path.join(dir, "package.json"));
    delete manifest.dependencies["@kolamui/motion"];
    await writeFile(path.join(dir, "package.json"), JSON.stringify(manifest, null, 2));
    const run = await kolam(["add", "ripple"], { cwd: dir, env });
    expect(run.exitCode).toBe(0);
    expect(run.installs.join("\n")).toContain("@kolamui/motion");
  });

  it("follows aliases.lib, and writes the import relative to the CSS file", async () => {
    const { dir, env } = await setUp([await ripple()], { aliases: { lib: "@/shared" } });
    const run = await kolam(["add", "ripple"], { cwd: dir, env });
    expect(run.exitCode).toBe(0);
    expect(await exists(path.join(dir, "src/shared/effects/ripple.ts"))).toBe(true);
    expect(await exists(path.join(dir, "src/shared/effects/ripple.css"))).toBe(true);
    expect(await read(dir, cssPath)).toContain('@import "../shared/effects/ripple.css";');
    expect(run.stdout.trim().split("\n").at(-1)).toBe(pass);
  });

  it("reports the files, the import and the line in --json", async () => {
    const { dir, env } = await setUp([await ripple()]);
    const run = await kolam(["add", "ripple", "--json"], { cwd: dir, env });
    expect(run.exitCode).toBe(0);
    expect(JSON.parse(run.stdout).result).toMatchObject({
      items: [
        {
          name: "ripple",
          files: [
            { path: "src/lib/effects/ripple.ts", status: "written" },
            { path: "src/lib/effects/ripple.css", status: "written" },
          ],
        },
      ],
      css: { path: cssPath, imports: ["../lib/effects/ripple.css"] },
      effects: [{ name: "ripple", next: pass }],
    });
  });

  it("--dry-run names the files and the import, and writes nothing", async () => {
    const { dir, env } = await setUp([await ripple()]);
    const before = await read(dir, cssPath);
    const run = await kolam(["add", "ripple", "--dry-run"], { cwd: dir, env });
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain("  src/lib/effects/ripple.ts  would write");
    expect(run.stdout).toContain("  src/lib/effects/ripple.css  would write");
    expect(run.stdout).toContain("  src/app/globals.css  would import ../lib/effects/ripple.css");
    expect(run.stdout).not.toContain("Pass ripple");
    expect(await read(dir, cssPath)).toBe(before);
    expect(await exists(path.join(dir, "src/lib/effects"))).toBe(false);
  });

  it("adding it again changes nothing: one import, the same files, the same line", async () => {
    const { dir, env } = await setUp([await ripple()]);
    await kolam(["add", "ripple"], { cwd: dir, env });
    const css = await read(dir, cssPath);
    const again = await kolam(["add", "ripple"], { cwd: dir, env });
    expect(again.exitCode).toBe(0);
    expect(again.stdout.trim().split("\n").at(-1)).toBe(pass);
    expect(await read(dir, cssPath)).toBe(css);
    expect(css.match(/ripple\.css/g)).toHaveLength(1);
  });

  it("kolam remove deletes the files and takes the import out again", async () => {
    const { dir, env } = await setUp([await ripple()]);
    const before = await read(dir, cssPath);
    await kolam(["add", "ripple"], { cwd: dir, env });
    const run = await kolam(["remove", "ripple", "--yes"], { cwd: dir, env });
    expect(run.exitCode).toBe(0);
    expect(await read(dir, cssPath)).toBe(before);
    expect(await exists(path.join(dir, "src/lib/effects/ripple.ts"))).toBe(false);
    expect(await exists(path.join(dir, "src/lib/effects/ripple.css"))).toBe(false);
  });

  it("is found by kind in kolam search", async () => {
    const { dir, env } = await setUp([await ripple()]);
    const run = await kolam(["search", "ripple", "--kind", "effect", "--json"], { cwd: dir, env });
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain('"effect"');
  });
});

describe("US-MOT-17 kolam add button after ripple", () => {
  it("adds nothing to the button's file when ripple is installed", async () => {
    const { dir, env } = await setUp([await button("1.0.0"), await ripple()]);
    await kolam(["add", "button"], { cwd: dir, env });
    const before = await read(dir, buttonPath);
    const run = await kolam(["add", "ripple"], { cwd: dir, env });
    expect(run.exitCode).toBe(0);
    expect(await read(dir, buttonPath)).toBe(before);
    expect(before.toLowerCase()).not.toContain("ripple");
    const lock = await readJson(path.join(dir, "kolam.lock"));
    expect(Object.keys(lock.items.button.files)).toEqual([buttonPath]);
  });

  it("updates an untouched button with no conflict", async () => {
    const { dir, env, server } = await setUp([await button("1.0.0"), await ripple()]);
    await kolam(["add", "button", "ripple"], { cwd: dir, env });
    await server.publish([await button("1.1.0")]);
    const run = await kolam(["add", "button", "--json"], { cwd: dir, env });
    expect(run.exitCode).toBe(0);
    const result = JSON.parse(run.stdout).result;
    expect(result.conflicts).toEqual([]);
    expect(result.items[0].files).toEqual([{ path: buttonPath, status: "fast-forward" }]);
    expect(await read(dir, buttonPath)).toBe(
      (await button("1.1.0")).files["registry/ui/button.tsx"],
    );
  });

  it("merges an update into a button the project edited, with no conflict, and keeps ripple", async () => {
    const { dir, env, server } = await setUp([await button("1.0.0"), await ripple()]);
    await kolam(["add", "button", "ripple"], { cwd: dir, env });
    const mine = (await read(dir, buttonPath)).replace(
      "/** Starts an action.",
      "/** Starts an action in our app.",
    );
    await writeFile(path.join(dir, buttonPath), mine);
    await server.publish([await button("1.1.0")]);
    const run = await kolam(["add", "button", "--yes", "--json"], { cwd: dir, env });
    expect(run.exitCode).toBe(0);
    const result = JSON.parse(run.stdout).result;
    expect(result.conflicts).toEqual([]);
    expect(result.items[0].files).toEqual([{ path: buttonPath, status: "merged" }]);
    const merged = await read(dir, buttonPath);
    expect(merged).toContain("/** Starts an action in our app.");
    expect(merged).toContain('"data-variant": variant ?? "default",');
    expect(merged.toLowerCase()).not.toContain("ripple");
    // The effect's own files are as they were installed.
    // The project has rsc on, and the file touches the document, so it starts with the directive:
    // that is what lets a server layout hand the effect to ThemeProvider.
    expect(await read(dir, "src/lib/effects/ripple.ts")).toBe(
      `"use client";\n\n${await ui("effects/ripple/ripple.ts")}`,
    );
    expect(await read(dir, cssPath)).toContain('@import "../lib/effects/ripple.css";');
  });
});

describe("US-MOT-17 kolam check", () => {
  const warning =
    '! Effect ripple looks for data-slot="button", and no component in this project has it, so it does nothing. Add the component, or take ripple out of ThemeProvider.';

  it("warns when no component in the project has the data-slot the effect looks for", async () => {
    const { dir, env } = await setUp([await ripple()]);
    await kolam(["add", "ripple"], { cwd: dir, env });
    const run = await kolam(["check"], { cwd: dir });
    expect(run.stdout.trim().split("\n")).toEqual([
      warning,
      "Nothing to fix. 1 warning to look at.",
    ]);
    expect(run.exitCode).toBe(0);
    expect((await kolam(["check", "--strict"], { cwd: dir })).exitCode).toBe(1);
    const json = await kolam(["check", "--json"], { cwd: dir });
    expect(JSON.parse(json.stdout).result).toMatchObject({
      ok: true,
      errors: [],
      warnings: [warning.slice(2)],
      effects: ["ripple"],
      presets: [],
    });
  });

  it("passes once the project has a button", async () => {
    const { dir, env } = await setUp([await button("1.0.0"), await ripple()]);
    await kolam(["add", "ripple", "button"], { cwd: dir, env });
    const run = await kolam(["check"], { cwd: dir });
    expect(run.stdout.trim()).toBe("✔ 1 effect in src/lib/effects: nothing to fix");
    expect(run.exitCode).toBe(0);
  });

  it("counts a component of the project's own with the slot, wherever it is", async () => {
    const { dir, env } = await setUp([await ripple()]);
    await kolam(["add", "ripple"], { cwd: dir, env });
    await writeFile(
      path.join(dir, "src/app/save-button.tsx"),
      'export const SaveButton = () => <button type="button" data-slot="button">Save</button>;\n',
    );
    const run = await kolam(["check"], { cwd: dir });
    expect(run.stdout.trim()).toBe("✔ 1 effect in src/lib/effects: nothing to fix");
  });

  it("fails an effect of the project's own with no reduced-motion form", async () => {
    const { dir, env } = await setUp([await button("1.0.0"), await ripple()]);
    await kolam(["add", "ripple", "button"], { cwd: dir, env });
    const file = path.join(dir, "src/lib/effects/ripple.ts");
    await writeFile(file, (await readFile(file, "utf8")).replace('  reducedMotion: "none",\n', ""));
    const run = await kolam(["check"], { cwd: dir });
    expect(run.stdout.trim().split("\n")).toEqual([
      "✖ Effect ripple has no reduced-motion form.",
      "1 to fix in src/lib/effects",
    ]);
    expect(run.exitCode).toBe(1);
  });

  it("checks presets and effects together", async () => {
    const { dir, env } = await setUp([await button("1.0.0"), await ripple()]);
    await kolam(["add", "ripple", "button"], { cwd: dir, env });
    await kolam(["motion", "new", "drop-in"], { cwd: dir });
    const run = await kolam(["check"], { cwd: dir });
    expect(run.stdout.trim()).toBe(
      "✔ 1 motion preset in src/lib/motion and 1 effect in src/lib/effects: nothing to fix",
    );
  });

  it("holds a registry's effect items to the rule: a declared reduced-motion form", async () => {
    const env = await noChromium();
    const manifest = (declared: Record<string, unknown>) => ({
      name: "acme",
      items: [
        {
          name: "ripple",
          kind: "effect",
          version: "1.0.0",
          title: "Ripple",
          files: ["registry/effects/ripple.ts", "registry/effects/ripple.css"],
          ...declared,
        },
      ],
    });
    const files = {
      "registry/effects/ripple.ts": await ui("effects/ripple/ripple.ts"),
      "registry/effects/ripple.css": await ui("effects/ripple/ripple.css"),
    };
    const undeclared = await registryProject(manifest({ targets: ["button"] }), files);
    const missing = await kolam(["check"], { cwd: undeclared, env });
    expect(missing.stdout).toContain("✖ Effect ripple has no reduced-motion form.");
    expect(missing.exitCode).toBe(1);
    const refused = await kolam(["build"], { cwd: undeclared, env });
    expect(refused.exitCode).toBe(1);
    expect(refused.stdout).toContain("✖ Effect ripple has no reduced-motion form.");

    const fine = await registryProject(
      manifest({ targets: ["button"], reducedMotion: "No ripple plays." }),
      files,
    );
    const clean = await kolam(["check"], { cwd: fine, env });
    expect(clean.stdout).not.toContain("✖");
    expect(clean.exitCode).toBe(0);
    const built = await kolam(["build"], { cwd: fine, env });
    expect(built.exitCode).toBe(0);
    const item = await readJson(path.join(fine, "public/r/ripple.json"));
    expect(item).toMatchObject({
      kind: "effect",
      targets: ["button"],
      reducedMotion: "No ripple plays.",
    });
    expect(
      item.files.map((file: { target: string; path: string }) => `${file.target}/${file.path}`),
    ).toEqual(["lib/ripple.ts", "lib/ripple.css"]);
  });
});
