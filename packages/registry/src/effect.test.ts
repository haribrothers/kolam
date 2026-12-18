import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { itemKind, kolamJson, registryItem, registryManifest } from "@kolamui/schema";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  buildRegistry,
  checkEffect,
  checkRegistry,
  directoryFiles,
  effectExportName,
  effectTargets,
  hasDataSlot,
  isKolamError,
  type KolamError,
  passToThemeProvider,
  planItemFiles,
} from "./index";

/** Kolam's own ripple effect and button, as they are in the UI package. */
const ui = (file: string) =>
  readFile(fileURLToPath(new URL(`../../ui/${file}`, import.meta.url)), "utf8");
const rippleModule = () => ui("effects/ripple/ripple.ts");
const rippleCss = () => ui("effects/ripple/ripple.css");

const reducedMotion = "No ripple plays. The button's normal pressed look still shows.";

describe("US-MOT-17 what kolam add says of an effect", () => {
  it("names the effect as its file exports it", () => {
    expect(effectExportName("ripple")).toBe("ripple");
    expect(effectExportName("glass-refraction")).toBe("glassRefraction");
    expect(effectExportName("focus-glow-2")).toBe("focusGlow2");
  });

  it("prints the line that turns ripple on, word for word", () => {
    expect(passToThemeProvider("ripple")).toBe(
      "Pass ripple to ThemeProvider: <ThemeProvider effects={[ripple]}>.",
    );
    expect(passToThemeProvider("glass-refraction")).toBe(
      "Pass glassRefraction to ThemeProvider: <ThemeProvider effects={[glassRefraction]}>.",
    );
  });
});

describe("US-MOT-17 the data-slot an effect looks for", () => {
  it("reads ripple's target from its code, without the ink's own slot", async () => {
    expect(effectTargets(await rippleModule())).toEqual(["button"]);
  });

  it("reads every selector, however it is quoted, and skips comments", () => {
    const source = `
      // not this one: [data-slot="tooltip"]
      const cards = document.querySelectorAll('[data-slot="card"]');
      const fields = \`[data-slot='input'], [data-slot=textarea]\`;
      const glow = document.createElement("span");
      glow.dataset.slot = "glow";
      glow.closest('[data-slot="glow"]');
    `;
    expect(effectTargets(source)).toEqual(["card", "input", "textarea"]);
  });

  it("finds the slot in Kolam's button, and in JSX and props written other ways", async () => {
    expect(hasDataSlot(await ui("src/button/button.tsx"), "button")).toBe(true);
    expect(hasDataSlot('<button data-slot="button" />', "button")).toBe(true);
    expect(hasDataSlot("<button data-slot={'button'} />", "button")).toBe(true);
    expect(hasDataSlot("const props = { 'data-slot': 'button' };", "button")).toBe(true);
    expect(hasDataSlot('<div data-slot="button-group" />', "button")).toBe(false);
    expect(hasDataSlot('// <button data-slot="button" />', "button")).toBe(false);
    expect(hasDataSlot('<span data-slot="badge" />', "button")).toBe(false);
  });
});

describe("US-MOT-17 the rules every effect follows", () => {
  it("passes ripple", async () => {
    const module = { file: "src/lib/effects/ripple.ts", content: await rippleModule() };
    expect(checkEffect({ name: "ripple", module })).toEqual({
      name: "ripple",
      errors: [],
      targets: ["button"],
    });
  });

  it('a defineEffect with no reducedMotion is "Effect <name> has no reduced-motion form."', async () => {
    const content = (await rippleModule()).replace('  reducedMotion: "none",\n', "");
    const report = checkEffect({ name: "ripple", module: { file: "ripple.ts", content } });
    expect(report.errors).toEqual(["Effect ripple has no reduced-motion form."]);
  });

  it("a file that defines no effect has no reduced-motion form either, under its file's name", () => {
    const module = { file: "glow.ts", content: "export const glow = { id: 'glow' };\n" };
    expect(checkEffect({ name: "glow", module }).errors).toEqual([
      "Effect glow has no reduced-motion form.",
    ]);
  });

  it("reads reducedMotion from the effect's own keys, not from a comment or another value", () => {
    const content = `import { defineEffect } from "@kolamui/motion";
export const glow = defineEffect({
  id: "glow",
  name: "Glow",
  // reducedMotion: "still",
  description: "Has no reducedMotion: at all",
  install() {
    const options = { reducedMotion: "none" };
    return () => options;
  },
});
`;
    expect(checkEffect({ name: "glow", module: { file: "glow.ts", content } }).errors).toEqual([
      "Effect glow has no reduced-motion form.",
    ]);
  });

  it("a registry item needs its reducedMotion and targets fields too", async () => {
    const module = { file: "registry/effects/ripple.ts", content: await rippleModule() };
    expect(
      checkEffect({ name: "ripple", module, declared: { reducedMotion: null, targets: null } })
        .errors,
    ).toEqual([
      "Effect ripple has no reduced-motion form.",
      'Effect ripple lists no targets. Name the data-slot it finds components by, such as "targets": ["button"].',
    ]);
    expect(
      checkEffect({
        name: "ripple",
        module,
        declared: { reducedMotion, targets: ["button"] },
      }).errors,
    ).toEqual([]);
  });
});

describe("US-MOT-17 the effect registry kind", () => {
  let dir: string;
  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), "kolam-effect-"));
    await mkdir(path.join(dir, "registry/effects"), { recursive: true });
    await writeFile(path.join(dir, "registry/effects/ripple.ts"), await rippleModule());
    await writeFile(path.join(dir, "registry/effects/ripple.css"), await rippleCss());
  });
  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  const declared = { targets: ["button"], reducedMotion };
  const manifest = (extra: Record<string, unknown> = declared) => ({
    name: "acme",
    items: [
      {
        name: "ripple",
        kind: "effect",
        version: "1.0.0",
        title: "Ripple",
        packages: ["@kolamui/motion"],
        files: ["registry/effects/ripple.*"],
        ...extra,
      },
    ],
  });

  it("is a kind the registry format accepts, with targets, reducedMotion and engines", () => {
    expect(itemKind.options).toContain("effect");
    const parsed = registryManifest.parse(manifest({ ...declared, engines: ["chromium"] }));
    expect(parsed.items[0]).toMatchObject({
      kind: "effect",
      targets: ["button"],
      reducedMotion,
      engines: ["chromium"],
    });
    for (const bad of [
      { engines: ["netscape"] },
      { engines: [] },
      { targets: [] },
      { targets: ['[data-slot="button"]'] },
      { reducedMotion: "  " },
    ]) {
      expect(
        registryManifest.safeParse(manifest({ ...declared, ...bad })).success,
        JSON.stringify(bad),
      ).toBe(false);
    }
  });

  it("builds ripple: its two files for lib, with its targets and reduced-motion form", async () => {
    const built = await buildRegistry(manifest(), { root: dir });
    expect(built.warnings).toEqual([]);
    const [item] = built.items;
    expect(item).toMatchObject({
      name: "ripple",
      kind: "effect",
      targets: ["button"],
      reducedMotion,
    });
    expect(item?.engines).toBeUndefined();
    expect(item?.files.map((file) => `${file.target}/${file.path}`)).toEqual([
      "lib/ripple.css",
      "lib/ripple.ts",
    ]);
    expect(registryItem.parse(item)).toMatchObject({ kind: "effect", targets: ["button"] });
    expect(built.index.items[0]).toMatchObject({ name: "ripple", kind: "effect" });
  });

  it("uses tokens only: ripple has no raw colour, radius or duration", async () => {
    const result = await checkRegistry(manifest(), directoryFiles(dir));
    expect(result.problems).toEqual([]);
    expect(result.rawValues).toEqual([]);
  });

  it("keeps the engines an effect declares", async () => {
    const built = await buildRegistry(manifest({ ...declared, engines: ["chromium"] }), {
      root: dir,
    });
    expect(built.items[0]?.engines).toEqual(["chromium"]);
  });

  it("installs the files in the effects folder of aliases.lib", async () => {
    const built = await buildRegistry(manifest(), { root: dir });
    const config = kolamJson.parse({
      tailwind: { css: "src/app/globals.css" },
      aliases: { lib: "@/lib" },
    });
    await writeFile(
      path.join(dir, "tsconfig.json"),
      JSON.stringify({ compilerOptions: { paths: { "@/*": ["./src/*"] } } }),
    );
    const planned = await planItemFiles(built.items[0] as never, dir, config);
    expect(planned.map((file) => file.path)).toEqual([
      "src/lib/effects/ripple.css",
      "src/lib/effects/ripple.ts",
    ]);
    expect(Buffer.from(planned[1]?.content ?? "").toString("utf8")).toBe(await rippleModule());
  });

  const buildError = async (input: unknown): Promise<KolamError> => {
    const error = await buildRegistry(input, { root: dir }).catch((thrown) => thrown);
    expect(isKolamError(error)).toBe(true);
    return error as KolamError;
  };

  it("refuses an item with no reducedMotion field, with the effect's exact line", async () => {
    const error = await buildError(manifest({ targets: ["button"] }));
    expect(error.code).toBe("E_VALIDATION");
    expect(error.fields?.map((field) => field.message)).toEqual([
      "Effect ripple has no reduced-motion form.",
    ]);
  });

  it("refuses an item whose defineEffect has no reducedMotion", async () => {
    await writeFile(
      path.join(dir, "registry/effects/ripple.ts"),
      (await rippleModule()).replace('  reducedMotion: "none",\n', ""),
    );
    expect((await buildError(manifest())).fields?.map((field) => field.message)).toEqual([
      "Effect ripple has no reduced-motion form.",
    ]);
  });

  it("refuses an item that lists no targets", async () => {
    const result = await checkRegistry(manifest({ reducedMotion }), directoryFiles(dir));
    expect(result.problems.map((problem) => `${problem.check}: ${problem.message}`)).toEqual([
      'schema: Effect ripple lists no targets. Name the data-slot it finds components by, such as "targets": ["button"].',
    ]);
  });

  it("refuses an effect item without its .ts file", async () => {
    const result = await checkRegistry(
      {
        ...manifest(),
        items: [{ ...manifest().items[0], files: ["registry/effects/ripple.css"] }],
      },
      directoryFiles(dir),
    );
    expect(result.problems.map((problem) => problem.message)).toEqual([
      "ripple is an effect, so its files are ripple.ts and, when it draws something, ripple.css.",
    ]);
  });
});
