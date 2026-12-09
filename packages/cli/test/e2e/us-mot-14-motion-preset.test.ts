import { readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { noChromium, registryProject } from "./authoring";
import { cleanup, kolam, project, readJson, registry, type TestItem } from "./support";

afterEach(cleanup);

const fixtureFolder = fileURLToPath(
  new URL("../../../testing/fixtures/motion-preset/", import.meta.url),
);
/** The two files of a new preset, as they are kept for comparison byte for byte. */
const fixture = (file: string) => readFile(path.join(fixtureFolder, file), "utf8");

const exists = (file: string) =>
  stat(file).then(
    () => true,
    () => false,
  );

const cssPath = "src/app/globals.css";
const read = (dir: string, file: string) => readFile(path.join(dir, file), "utf8");

async function setUp(extra: Record<string, unknown> = {}) {
  const dir = await project("next-app");
  await writeFile(
    path.join(dir, "kolam.json"),
    JSON.stringify({ tailwind: { css: cssPath }, rsc: true, ...extra }),
  );
  return dir;
}

/** A preset as a registry author publishes it: the same two files, with its reduced form. */
async function presetItem(name = "drop-in"): Promise<TestItem> {
  const rename = (text: string) => text.replaceAll("drop-in", name);
  return {
    name,
    kind: "motion-preset",
    title: "Drop in",
    reduced: "fade",
    files: {
      [`registry/motion/${name}.css`]: rename(await fixture("drop-in.css")),
      [`registry/motion/${name}.ts`]: rename(await fixture("drop-in.ts")),
    },
  };
}

/** A preset's CSS with its reduced-motion block gone and a raw duration in its rule. */
async function brokenCss(name: string): Promise<string> {
  const written = (await fixture("drop-in.css")).replaceAll("drop-in", name);
  return written
    .slice(0, written.indexOf("/* Reduced motion"))
    .replace("var(--k-motion-duration, var(--duration-base))", "300ms");
}

describe("US-MOT-14 kolam motion new", () => {
  it("writes lib/motion/drop-in.css and drop-in.ts and imports the CSS in the project's CSS file", async () => {
    const dir = await setUp();
    const before = await read(dir, cssPath);
    const run = await kolam(["motion", "new", "drop-in"], { cwd: dir });
    expect(run.exitCode).toBe(0);
    expect(run.stdout.trim().split("\n")).toEqual([
      "✔ src/lib/motion/drop-in.css  keyframes, tokens and a reduced-motion fade",
      "✔ src/lib/motion/drop-in.ts  defineMotionPreset() and the name's type",
      "✔ src/app/globals.css imports the CSS",
      'Next: shape the movement in drop-in.css, add import "@/lib/motion/drop-in" where your app starts, then use <Motion preset="drop-in">.',
    ]);
    expect(await read(dir, "src/lib/motion/drop-in.css")).toBe(await fixture("drop-in.css"));
    expect(await read(dir, "src/lib/motion/drop-in.ts")).toBe(await fixture("drop-in.ts"));
    expect(await read(dir, cssPath)).toBe(
      before.replace(
        '@import "tailwindcss";\n',
        '@import "tailwindcss";\n@import "../lib/motion/drop-in.css";\n',
      ),
    );
    expect(run.installs).toEqual([]);
  });

  it("follows aliases.lib, and writes the import relative to the CSS file", async () => {
    const dir = await setUp({ aliases: { lib: "@/shared" } });
    const run = await kolam(["motion", "new", "slide-down", "--json"], { cwd: dir });
    expect(run.exitCode).toBe(0);
    const result = JSON.parse(run.stdout).result;
    expect(result).toMatchObject({
      name: "slide-down",
      files: [
        { path: "src/shared/motion/slide-down.css", status: "written" },
        { path: "src/shared/motion/slide-down.ts", status: "written" },
      ],
      css: { path: cssPath, import: "../shared/motion/slide-down.css", status: "edited" },
      module: "@/shared/motion/slide-down",
    });
    expect(await read(dir, "src/shared/motion/slide-down.ts")).toContain('name: "slide-down",');
    expect(await read(dir, cssPath)).toContain('@import "../shared/motion/slide-down.css";');
  });

  it("imports each preset once, however many presets the project has", async () => {
    const dir = await setUp();
    await kolam(["motion", "new", "drop-in"], { cwd: dir });
    await kolam(["motion", "new", "slide-down"], { cwd: dir });
    const css = await read(dir, cssPath);
    expect(
      css.startsWith(
        '@import "tailwindcss";\n@import "../lib/motion/drop-in.css";\n@import "../lib/motion/slide-down.css";\n',
      ),
    ).toBe(true);
    // A project that already imports the file gets no second import.
    await writeFile(
      path.join(dir, cssPath),
      css.replace(
        '@import "tailwindcss";\n',
        '@import "tailwindcss";\n@import "../lib/motion/wobble.css";\n',
      ),
    );
    const run = await kolam(["motion", "new", "wobble"], { cwd: dir });
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain("✔ src/app/globals.css already imports it");
    expect((await read(dir, cssPath)).match(/wobble\.css/g)).toHaveLength(1);
  });

  it("fails with E_VALIDATION and exit 1 for a built-in name, and writes nothing", async () => {
    const dir = await setUp();
    const before = await read(dir, cssPath);
    for (const name of ["fade-up", "pop", "trace"]) {
      const run = await kolam(["motion", "new", name, "--json"], { cwd: dir });
      expect(run.exitCode, name).toBe(1);
      expect(JSON.parse(run.stdout)).toMatchObject({
        ok: false,
        command: "motion new",
        error: {
          code: "E_VALIDATION",
          message: `${name} is a built-in preset. Pick another name.`,
        },
      });
      expect(await exists(path.join(dir, `src/lib/motion/${name}.css`))).toBe(false);
    }
    const plain = await kolam(["motion", "new", "fade-up"], { cwd: dir });
    expect(plain.exitCode).toBe(1);
    expect(plain.stdout.trim()).toBe("✖ fade-up is a built-in preset. Pick another name.");
    expect(await read(dir, cssPath)).toBe(before);
  });

  it("fails with E_VALIDATION and exit 1 for a name that is taken, and leaves the files alone", async () => {
    const dir = await setUp();
    await kolam(["motion", "new", "drop-in"], { cwd: dir });
    const file = path.join(dir, "src/lib/motion/drop-in.css");
    await writeFile(file, `${await readFile(file, "utf8")}/* my movement */\n`);
    const css = await read(dir, cssPath);
    const run = await kolam(["motion", "new", "drop-in", "--json"], { cwd: dir });
    expect(run.exitCode).toBe(1);
    expect(JSON.parse(run.stdout).error).toMatchObject({
      code: "E_VALIDATION",
      message:
        "There's already a preset called drop-in (src/lib/motion/drop-in.css). Pick another name, or edit that file.",
    });
    expect(await readFile(file, "utf8")).toContain("/* my movement */");
    expect(await read(dir, cssPath)).toBe(css);
    // Either file takes the name.
    const lone = await setUp();
    await kolam(["motion", "new", "wobble"], { cwd: lone });
    await rm(path.join(lone, "src/lib/motion/wobble.css"));
    const again = await kolam(["motion", "new", "wobble", "--json"], { cwd: lone });
    expect(again.exitCode).toBe(1);
    expect(JSON.parse(again.stdout).error.message).toContain("(src/lib/motion/wobble.ts)");
  });

  it("fails with E_VALIDATION for a name that isn't kebab-case", async () => {
    const dir = await setUp();
    for (const name of ["DropIn", "drop_in", "3d-turn", "none"]) {
      const run = await kolam(["motion", "new", name, "--json"], { cwd: dir });
      expect(run.exitCode, name).toBe(1);
      expect(JSON.parse(run.stdout).error.code, name).toBe("E_VALIDATION");
    }
    expect(await exists(path.join(dir, "src/lib/motion"))).toBe(false);
  });

  it("--dry-run says what it would write and writes nothing", async () => {
    const dir = await setUp();
    const before = await read(dir, cssPath);
    const run = await kolam(["motion", "new", "drop-in", "--dry-run"], { cwd: dir });
    expect(run.exitCode).toBe(0);
    expect(run.stdout.trim().split("\n")).toEqual([
      "Dry run. Nothing was written.",
      "  src/lib/motion/drop-in.css  would write",
      "  src/lib/motion/drop-in.ts  would write",
      "  src/app/globals.css  would import ../lib/motion/drop-in.css",
    ]);
    expect(await exists(path.join(dir, "src/lib/motion"))).toBe(false);
    expect(await read(dir, cssPath)).toBe(before);
    const json = await kolam(["motion", "new", "drop-in", "--dry-run", "--json"], { cwd: dir });
    expect(JSON.parse(json.stdout).result).toMatchObject({ dryRun: true, name: "drop-in" });
  });

  it("kolam restore undoes it: the two files go and the CSS file comes back", async () => {
    const dir = await setUp();
    const before = await read(dir, cssPath);
    await kolam(["motion", "new", "drop-in"], { cwd: dir });
    const restore = await kolam(["restore"], { cwd: dir });
    expect(restore.exitCode).toBe(0);
    expect(await read(dir, cssPath)).toBe(before);
    expect(await exists(path.join(dir, "src/lib/motion/drop-in.css"))).toBe(false);
    expect(await exists(path.join(dir, "src/lib/motion/drop-in.ts"))).toBe(false);
  });

  it("says to add the motion wrappers in a project without @kolamui/motion", async () => {
    const dir = await setUp();
    const manifest = await readJson(path.join(dir, "package.json"));
    delete manifest.dependencies["@kolamui/motion"];
    await writeFile(path.join(dir, "package.json"), JSON.stringify(manifest, null, 2));
    const run = await kolam(["motion", "new", "drop-in"], { cwd: dir });
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain(
      "! This project doesn't have @kolamui/motion yet. Add it with npx kolamui add motion.",
    );
  });

  it("needs a project that is set up", async () => {
    const dir = await project("next-app");
    const run = await kolam(["motion", "new", "drop-in", "--json"], { cwd: dir });
    expect(run.exitCode).toBe(1);
    expect(JSON.parse(run.stdout).error.code).toBe("E_VALIDATION");
  });
});

describe("US-MOT-14 kolam check", () => {
  it("passes a freshly written preset", async () => {
    const dir = await setUp();
    await kolam(["motion", "new", "drop-in"], { cwd: dir });
    const run = await kolam(["check"], { cwd: dir });
    expect(run.stdout.trim()).toBe("✔ 1 motion preset in src/lib/motion: nothing to fix");
    expect(run.exitCode).toBe(0);
  });

  it('prints "Preset drop-in has no reduced-motion form." and exits 1 for CSS with no reduced-motion block', async () => {
    const dir = await setUp();
    await kolam(["motion", "new", "drop-in"], { cwd: dir });
    const file = path.join(dir, "src/lib/motion/drop-in.css");
    const written = await readFile(file, "utf8");
    await writeFile(file, written.slice(0, written.indexOf("/* Reduced motion")));
    const run = await kolam(["check"], { cwd: dir });
    expect(run.stdout.trim().split("\n")).toEqual([
      "✖ Preset drop-in has no reduced-motion form.",
      "1 to fix in src/lib/motion",
    ]);
    expect(run.exitCode).toBe(1);
  });

  it("prints the same line and exits 1 for a defineMotionPreset with no reduced", async () => {
    const dir = await setUp();
    await kolam(["motion", "new", "drop-in"], { cwd: dir });
    const file = path.join(dir, "src/lib/motion/drop-in.ts");
    await writeFile(file, (await readFile(file, "utf8")).replace('  reduced: "fade",\n', ""));
    const run = await kolam(["check", "--json"], { cwd: dir });
    expect(run.exitCode).toBe(1);
    expect(JSON.parse(run.stdout)).toMatchObject({
      ok: true,
      command: "check",
      result: {
        ok: false,
        errors: ["Preset drop-in has no reduced-motion form."],
        warnings: [],
        presets: ["drop-in"],
      },
    });
    expect(run.stderr).toContain("✖ Preset drop-in has no reduced-motion form.");
  });

  it("warns about a raw duration and names the nearest token, without failing", async () => {
    const dir = await setUp();
    await kolam(["motion", "new", "drop-in"], { cwd: dir });
    const file = path.join(dir, "src/lib/motion/drop-in.css");
    await writeFile(
      file,
      (await readFile(file, "utf8")).replace(
        "var(--k-motion-duration, var(--duration-base))",
        "300ms",
      ),
    );
    const run = await kolam(["check"], { cwd: dir });
    expect(run.stdout.trim().split("\n")).toEqual([
      "! drop-in.css:14 uses 300ms. Use --duration-slow.",
      "Nothing to fix. 1 warning to look at.",
    ]);
    expect(run.exitCode).toBe(0);
    expect((await kolam(["check", "--strict"], { cwd: dir })).exitCode).toBe(1);
  });

  it("reports both problems of one preset together", async () => {
    const dir = await setUp();
    await kolam(["motion", "new", "slide-down"], { cwd: dir });
    await writeFile(path.join(dir, "src/lib/motion/slide-down.css"), await brokenCss("slide-down"));
    const run = await kolam(["check"], { cwd: dir });
    expect(run.stdout.trim().split("\n")).toEqual([
      "✖ Preset slide-down has no reduced-motion form.",
      "! slide-down.css:14 uses 300ms. Use --duration-slow.",
      "1 to fix in src/lib/motion",
    ]);
    expect(run.exitCode).toBe(1);
  });

  it("reports a preset that reuses a built-in name, with its file", async () => {
    const dir = await setUp();
    await kolam(["motion", "new", "drop-in"], { cwd: dir });
    for (const extension of ["css", "ts"]) {
      const from = await read(dir, `src/lib/motion/drop-in.${extension}`);
      await writeFile(
        path.join(dir, `src/lib/motion/fade-up.${extension}`),
        from.replaceAll("drop-in", "fade-up"),
      );
    }
    const run = await kolam(["check"], { cwd: dir });
    expect(run.stdout.trim().split("\n")).toEqual([
      "✖ Preset fade-up has the name of a built-in preset (src/lib/motion/fade-up.ts). Give it another name.",
      "1 to fix in src/lib/motion",
    ]);
    expect(run.exitCode).toBe(1);
  });

  it("still asks for a registry in a project with no presets of its own", async () => {
    const dir = await setUp();
    const run = await kolam(["check", "--json"], { cwd: dir });
    expect(run.exitCode).toBe(1);
    expect(JSON.parse(run.stdout).error.message).toContain("There's no kolam-registry.json here.");
  });

  it("holds a registry's motion-preset items to the same rules", async () => {
    const env = await noChromium();
    const manifest = (reduced: boolean) => ({
      name: "acme",
      items: [
        {
          name: "slide-down",
          kind: "motion-preset",
          version: "1.0.0",
          title: "Slide down",
          ...(reduced ? { reduced: "fade" } : {}),
          files: ["registry/motion/slide-down.css", "registry/motion/slide-down.ts"],
        },
      ],
    });
    const module = (await fixture("drop-in.ts")).replaceAll("drop-in", "slide-down");
    const good = (await fixture("drop-in.css")).replaceAll("drop-in", "slide-down");
    const dir = await registryProject(manifest(true), {
      "registry/motion/slide-down.css": await brokenCss("slide-down"),
      "registry/motion/slide-down.ts": module,
    });
    const run = await kolam(["check"], { cwd: dir, env });
    const lines = run.stdout.trim().split("\n");
    expect(lines).toContain("✖ Preset slide-down has no reduced-motion form.");
    expect(lines).toContain("! slide-down.css:14 uses 300ms. Use --duration-slow.");
    expect(lines.at(-1)).toBe("1 to fix before you publish");
    expect(run.exitCode).toBe(1);

    // Its build is refused for the same reason, and warns about the duration.
    const build = await kolam(["build"], { cwd: dir, env });
    expect(build.exitCode).toBe(1);
    expect(build.stdout).toContain("✖ Preset slide-down has no reduced-motion form.");
    expect(build.stdout).toContain("! slide-down.css:14 uses 300ms. Use --duration-slow.");

    // An item with no reduced field is refused too, whatever its files say.
    const undeclared = await registryProject(manifest(false), {
      "registry/motion/slide-down.css": good,
      "registry/motion/slide-down.ts": module,
    });
    const missing = await kolam(["check"], { cwd: undeclared, env });
    expect(missing.stdout).toContain("✖ Preset slide-down has no reduced-motion form.");
    expect(missing.exitCode).toBe(1);

    const fine = await registryProject(manifest(true), {
      "registry/motion/slide-down.css": good,
      "registry/motion/slide-down.ts": module,
    });
    const clean = await kolam(["check"], { cwd: fine, env });
    expect(clean.stdout).not.toContain("✖");
    expect(clean.stdout).not.toContain("slide-down");
    expect(clean.exitCode).toBe(0);
    const built = await kolam(["build"], { cwd: fine, env });
    expect(built.exitCode).toBe(0);
    const item = await readJson(path.join(fine, "public/r/slide-down.json"));
    expect(item).toMatchObject({ kind: "motion-preset", reduced: "fade" });
    expect(
      item.files.map((file: { target: string; path: string }) => `${file.target}/${file.path}`),
    ).toEqual(["lib/slide-down.css", "lib/slide-down.ts"]);
  });
});

describe("US-MOT-14 kolam add @acme/drop-in", () => {
  async function acmeProject(item: TestItem) {
    const kolamRegistry = await registry([]);
    const acme = await registry([item]);
    const dir = await setUp({ registries: { "@acme": `${acme.url}/{name}.json` } });
    return { dir, acme, env: { KOLAM_REGISTRY_URL: kolamRegistry.url } };
  }

  it("writes the same two files to lib/motion and imports the CSS", async () => {
    const { dir, env } = await acmeProject(await presetItem());
    const before = await read(dir, cssPath);
    const run = await kolam(["add", "@acme/drop-in"], { cwd: dir, env });
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain("✔ @acme/drop-in — 2 files");
    expect(run.stdout).toContain("✔ src/app/globals.css imports ../lib/motion/drop-in.css");
    // The same two files kolam motion new writes, byte for byte.
    expect(await read(dir, "src/lib/motion/drop-in.css")).toBe(await fixture("drop-in.css"));
    expect(await read(dir, "src/lib/motion/drop-in.ts")).toBe(await fixture("drop-in.ts"));
    expect(await read(dir, cssPath)).toBe(
      before.replace(
        '@import "tailwindcss";\n',
        '@import "tailwindcss";\n@import "../lib/motion/drop-in.css";\n',
      ),
    );
    const lock = await readJson(path.join(dir, "kolam.lock"));
    expect(Object.keys(lock.items["@acme/drop-in"].files)).toEqual([
      "src/lib/motion/drop-in.css",
      "src/lib/motion/drop-in.ts",
    ]);
    expect(run.installs).toEqual([]);
    // And kolam check accepts what it installed.
    const check = await kolam(["check"], { cwd: dir });
    expect(check.stdout.trim()).toBe("✔ 1 motion preset in src/lib/motion: nothing to fix");
  });

  it("adding it again changes nothing: one import, the same files", async () => {
    const { dir, env } = await acmeProject(await presetItem());
    await kolam(["add", "@acme/drop-in"], { cwd: dir, env });
    const css = await read(dir, cssPath);
    const again = await kolam(["add", "@acme/drop-in", "--json"], { cwd: dir, env });
    expect(again.exitCode).toBe(0);
    const result = JSON.parse(again.stdout).result;
    expect(result.items[0].files).toEqual([
      { path: "src/lib/motion/drop-in.css", status: "unchanged" },
      { path: "src/lib/motion/drop-in.ts", status: "unchanged" },
    ]);
    expect(result.css).toBeUndefined();
    expect(await read(dir, cssPath)).toBe(css);
    expect(css.match(/drop-in\.css/g)).toHaveLength(1);
  });

  it("--dry-run names the files and the import and writes nothing", async () => {
    const { dir, env } = await acmeProject(await presetItem());
    const before = await read(dir, cssPath);
    const run = await kolam(["add", "@acme/drop-in", "--dry-run"], { cwd: dir, env });
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain("  src/lib/motion/drop-in.css  would write");
    expect(run.stdout).toContain("  src/lib/motion/drop-in.ts  would write");
    expect(run.stdout).toContain("  src/app/globals.css  would import ../lib/motion/drop-in.css");
    expect(await read(dir, cssPath)).toBe(before);
    expect(await exists(path.join(dir, "src/lib/motion"))).toBe(false);
  });

  it("reports the import in --json, and kolam restore undoes the files and the import", async () => {
    const { dir, env } = await acmeProject(await presetItem());
    const before = await read(dir, cssPath);
    const run = await kolam(["add", "@acme/drop-in", "--json"], { cwd: dir, env });
    expect(JSON.parse(run.stdout).result).toMatchObject({
      items: [{ name: "@acme/drop-in", registry: "@acme" }],
      css: { path: cssPath, imports: ["../lib/motion/drop-in.css"] },
    });
    const restore = await kolam(["restore"], { cwd: dir });
    expect(restore.exitCode).toBe(0);
    expect(await read(dir, cssPath)).toBe(before);
    expect(await exists(path.join(dir, "src/lib/motion/drop-in.css"))).toBe(false);
  });

  it("kolam remove deletes the files and takes the import out again", async () => {
    const { dir, env } = await acmeProject(await presetItem());
    const before = await read(dir, cssPath);
    await kolam(["add", "@acme/drop-in"], { cwd: dir, env });
    const run = await kolam(["remove", "@acme/drop-in", "--yes"], { cwd: dir, env });
    expect(run.exitCode).toBe(0);
    expect(await read(dir, cssPath)).toBe(before);
    expect(await exists(path.join(dir, "src/lib/motion/drop-in.css"))).toBe(false);
    expect(await exists(path.join(dir, "src/lib/motion/drop-in.ts"))).toBe(false);
  });

  it("is found by kind in kolam search", async () => {
    const { dir, env } = await acmeProject(await presetItem());
    const run = await kolam(["search", "drop", "--kind", "motion-preset", "--json"], {
      cwd: dir,
      env,
    });
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain('"motion-preset"');
  });
});
