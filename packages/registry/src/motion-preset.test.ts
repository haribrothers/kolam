import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { builtInMotionPresets, kolamJson } from "@kolamui/schema";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  buildRegistry,
  checkMotionPreset,
  checkRegistry,
  directoryFiles,
  isKolamError,
  type KolamError,
  motionPresetCss,
  motionPresetFiles,
  motionPresetModule,
  motionPresetNameProblem,
  planItemFiles,
} from "./index";

const fixture = (file: string) =>
  readFile(
    fileURLToPath(new URL(`../../testing/fixtures/motion-preset/${file}`, import.meta.url)),
    "utf8",
  );

const css = (name: string, content = motionPresetCss(name)) => ({
  file: `src/lib/motion/${name}.css`,
  content,
});
const module = (name: string, content = motionPresetModule(name)) => ({
  file: `src/lib/motion/${name}.ts`,
  content,
});

/** A preset's CSS with its reduced-motion block (and the rule after it) taken out. */
const withoutReducedBlock = (name: string) => {
  const written = motionPresetCss(name);
  return written.slice(0, written.indexOf("/* Reduced motion"));
};

describe("US-MOT-14 the files kolam motion new writes", () => {
  it("writes drop-in.css byte for byte: keyframes, the token rule and a reduced-motion fade", async () => {
    const written = motionPresetCss("drop-in");
    expect(written).toBe(await fixture("drop-in.css"));
    expect(written).toContain("@keyframes drop-in {");
    expect(written).toContain('[data-motion="drop-in"]');
    expect(written).toContain(
      "animation-duration: var(--k-motion-duration, var(--duration-base));",
    );
    expect(written).toContain(
      "animation-timing-function: var(--k-motion-ease, var(--ease-enter));",
    );
    const reduced = written.slice(written.indexOf("@media (prefers-reduced-motion: reduce)"));
    expect(reduced).toContain("animation-name: k-fade;");
    expect(reduced).toContain("animation-duration: var(--duration-fast);");
  });

  it("writes drop-in.ts byte for byte: defineMotionPreset and the type that adds the name", async () => {
    const written = motionPresetModule("drop-in");
    expect(written).toBe(await fixture("drop-in.ts"));
    expect(written).toContain('import { defineMotionPreset } from "@kolamui/motion";');
    expect(written).toMatch(
      /defineMotionPreset\(\{\n {2}name: "drop-in",\n {2}reduced: "fade",\n\}\);/,
    );
    expect(written).toMatch(
      /declare module "@kolamui\/motion" \{\n {2}interface CustomMotionPresets \{\n {4}"drop-in": true;\n {2}\}\n\}/,
    );
  });

  it("names the two files after the preset", () => {
    const files = motionPresetFiles("slide-down");
    expect(files.css.name).toBe("slide-down.css");
    expect(files.module.name).toBe("slide-down.ts");
    expect(files.css.content).toBe(motionPresetCss("slide-down"));
    expect(files.module.content).toBe(motionPresetModule("slide-down"));
  });

  it('writes a preset that plays nothing with reduced motion for reduced "none"', () => {
    const written = motionPresetCss("nudge", "none");
    expect(written).not.toContain("k-fade");
    expect(written.match(/animation-name: none;/g)).toHaveLength(2);
    expect(motionPresetModule("nudge", "none")).toContain('reduced: "none",');
  });

  it("a freshly written preset passes every check", () => {
    for (const reduced of ["fade", "none"] as const) {
      const report = checkMotionPreset({
        name: "drop-in",
        css: css("drop-in", motionPresetCss("drop-in", reduced)),
        module: module("drop-in", motionPresetModule("drop-in", reduced)),
      });
      expect(report).toEqual({ name: "drop-in", errors: [], durations: [] });
    }
  });
});

describe("US-MOT-14 preset names", () => {
  it("accepts a kebab-case name that starts with a letter", () => {
    for (const name of ["drop-in", "wobble", "slide-down-2"]) {
      expect(motionPresetNameProblem(name), name).toBeUndefined();
    }
  });

  it("refuses every built-in preset name", () => {
    expect(builtInMotionPresets).toHaveLength(22);
    for (const name of builtInMotionPresets) {
      expect(motionPresetNameProblem(name)).toBe(
        `${name} is a built-in preset. Pick another name.`,
      );
    }
  });

  it("refuses a name that isn't kebab-case, starts with a digit or is a CSS keyword", () => {
    for (const name of ["DropIn", "drop_in", "drop--in", "-drop", "3d-turn", ""]) {
      expect(motionPresetNameProblem(name), name).toContain("isn't a preset name");
    }
    expect(motionPresetNameProblem("none")).toBe(
      "none means something else in CSS. Pick another name.",
    );
  });
});

describe("US-MOT-14 the rules every preset follows", () => {
  it('a preset CSS with no reduced-motion block is "Preset <name> has no reduced-motion form."', () => {
    const report = checkMotionPreset({
      name: "drop-in",
      css: css("drop-in", withoutReducedBlock("drop-in")),
      module: module("drop-in"),
    });
    expect(report.errors).toEqual(["Preset drop-in has no reduced-motion form."]);
  });

  it("a reduced-motion block that is only a comment doesn't count", () => {
    const report = checkMotionPreset({
      name: "drop-in",
      css: css(
        "drop-in",
        `${withoutReducedBlock("drop-in")}/* @media (prefers-reduced-motion: reduce) { } */\n`,
      ),
      module: module("drop-in"),
    });
    expect(report.errors).toEqual(["Preset drop-in has no reduced-motion form."]);
  });

  it("a block for people who have no preference isn't a reduced-motion form", () => {
    const report = checkMotionPreset({
      name: "drop-in",
      css: css(
        "drop-in",
        `${withoutReducedBlock("drop-in")}@media (prefers-reduced-motion: no-preference) {\n  [data-motion="drop-in"] { animation-name: drop-in; }\n}\n`,
      ),
      module: module("drop-in"),
    });
    expect(report.errors).toEqual(["Preset drop-in has no reduced-motion form."]);
  });

  it("a defineMotionPreset with no reduced is the same error, once", () => {
    const noReduced = motionPresetModule("drop-in").replace('  reduced: "fade",\n', "");
    expect(noReduced).not.toContain("reduced:");
    const report = checkMotionPreset({
      name: "drop-in",
      css: css("drop-in"),
      module: module("drop-in", noReduced),
    });
    expect(report.errors).toEqual(["Preset drop-in has no reduced-motion form."]);
    // Missing in both files is still one line.
    const both = checkMotionPreset({
      name: "drop-in",
      css: css("drop-in", withoutReducedBlock("drop-in")),
      module: module("drop-in", noReduced),
    });
    expect(both.errors).toEqual(["Preset drop-in has no reduced-motion form."]);
  });

  it("reads reduced from the preset's own keys, not from a comment, its from or another value", () => {
    const tricky = `import { defineMotionPreset } from "@kolamui/motion";
// reduced: "fade"
export default defineMotionPreset({
  name: "reduced",
  spring: "bouncy",
  from: { scale: 0.9 /* reduced: "fade" */ },
});
`;
    expect(
      checkMotionPreset({ name: "reduced", module: module("reduced", tricky) }).errors,
    ).toEqual(["Preset reduced has no reduced-motion form."]);
  });

  it("a spring preset needs no CSS, only its reduced form", () => {
    const wobble = `import { defineMotionPreset } from "@kolamui/motion";

export default defineMotionPreset({
  name: "wobble",
  spring: "bouncy",
  from: { scale: 0.9 },
  reduced: "fade",
});
`;
    expect(checkMotionPreset({ name: "wobble", module: module("wobble", wobble) })).toEqual({
      name: "wobble",
      errors: [],
      durations: [],
    });
    expect(
      checkMotionPreset({
        name: "wobble",
        module: module("wobble", wobble.replace('  reduced: "fade",\n', "")),
      }).errors,
    ).toEqual(["Preset wobble has no reduced-motion form."]);
  });

  it("finds raw durations in ms and s, with their line, and leaves tokens and zero alone", () => {
    const written = motionPresetCss("drop-in")
      .replace("var(--k-motion-duration, var(--duration-base))", "300ms")
      .replace(
        "animation-timing-function: var(--k-motion-ease, var(--ease-enter));",
        "animation-timing-function: var(--k-motion-ease, var(--ease-enter));\n  animation-delay: 0.05s;\n  transition-delay: 0s;\n  /* was 450ms */",
      );
    const report = checkMotionPreset({
      name: "drop-in",
      css: css("drop-in", written),
      module: module("drop-in"),
    });
    expect(report.errors).toEqual([]);
    expect(report.durations).toEqual([
      { preset: "drop-in", file: "src/lib/motion/drop-in.css", line: 14, text: "300ms", ms: 300 },
      { preset: "drop-in", file: "src/lib/motion/drop-in.css", line: 16, text: "0.05s", ms: 50 },
    ]);
  });

  it("a preset that takes a built-in name is reported with its file", () => {
    const report = checkMotionPreset({
      name: "fade-up",
      css: css("fade-up"),
      module: module("fade-up"),
    });
    expect(report.errors).toEqual([
      "Preset fade-up has the name of a built-in preset (src/lib/motion/fade-up.ts). Give it another name.",
    ]);
    // The name that counts is the one defineMotionPreset gives, whatever the file is called.
    const renamed = checkMotionPreset({
      name: "my-pop",
      module: module("my-pop", motionPresetModule("pop")),
    });
    expect(renamed.name).toBe("pop");
    expect(renamed.errors).toEqual([
      "Preset pop has the name of a built-in preset (src/lib/motion/my-pop.ts). Give it another name.",
    ]);
  });
});

describe("US-MOT-14 the motion-preset registry kind", () => {
  let dir: string;
  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), "kolam-preset-"));
    await mkdir(path.join(dir, "registry/motion"), { recursive: true });
  });
  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  const write = async (name: string, files: { css?: string; module?: string }) => {
    if (files.css !== undefined)
      await writeFile(path.join(dir, `registry/motion/${name}.css`), files.css);
    if (files.module !== undefined)
      await writeFile(path.join(dir, `registry/motion/${name}.ts`), files.module);
  };
  const manifest = (name: string, extra: Record<string, unknown> = { reduced: "fade" }) => ({
    name: "acme",
    items: [
      {
        name,
        kind: "motion-preset",
        version: "1.0.0",
        title: name,
        files: [`registry/motion/${name}.*`],
        ...extra,
      },
    ],
  });

  it("builds a preset item: two files for lib, with its reduced form", async () => {
    await write("drop-in", {
      css: motionPresetCss("drop-in"),
      module: motionPresetModule("drop-in"),
    });
    const built = await buildRegistry(manifest("drop-in"), { root: dir });
    expect(built.warnings).toEqual([]);
    const [item] = built.items;
    expect(item).toMatchObject({ name: "drop-in", kind: "motion-preset", reduced: "fade" });
    expect(item?.files.map((file) => `${file.target}/${file.path}`)).toEqual([
      "lib/drop-in.css",
      "lib/drop-in.ts",
    ]);
    expect(built.index.items[0]).toMatchObject({ name: "drop-in", kind: "motion-preset" });
  });

  it("installs the two files in the motion folder of aliases.lib", async () => {
    await write("drop-in", {
      css: motionPresetCss("drop-in"),
      module: motionPresetModule("drop-in"),
    });
    const built = await buildRegistry(manifest("drop-in"), { root: dir });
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
      "src/lib/motion/drop-in.css",
      "src/lib/motion/drop-in.ts",
    ]);
    expect(Buffer.from(planned[0]?.content ?? "").toString("utf8")).toBe(
      await fixture("drop-in.css"),
    );
    expect(Buffer.from(planned[1]?.content ?? "").toString("utf8")).toBe(
      await fixture("drop-in.ts"),
    );
  });

  const buildError = async (input: unknown): Promise<KolamError> => {
    const error = await buildRegistry(input, { root: dir }).catch((thrown) => thrown);
    expect(isKolamError(error)).toBe(true);
    return error as KolamError;
  };

  it("refuses an item with no reduced field, with the preset's exact line", async () => {
    await write("drop-in", {
      css: motionPresetCss("drop-in"),
      module: motionPresetModule("drop-in"),
    });
    const error = await buildError(manifest("drop-in", {}));
    expect(error.code).toBe("E_VALIDATION");
    expect(error.fields?.map((field) => field.message)).toEqual([
      "Preset drop-in has no reduced-motion form.",
    ]);
  });

  it("refuses an item whose CSS has no reduced-motion block, or whose name is built in", async () => {
    await write("drop-in", {
      css: withoutReducedBlock("drop-in"),
      module: motionPresetModule("drop-in"),
    });
    expect((await buildError(manifest("drop-in"))).fields?.map((field) => field.message)).toEqual([
      "Preset drop-in has no reduced-motion form.",
    ]);
    await write("shake", { css: motionPresetCss("shake"), module: motionPresetModule("shake") });
    const result = await checkRegistry(manifest("shake"), directoryFiles(dir));
    expect(result.problems.map((problem) => `${problem.check}: ${problem.message}`)).toEqual([
      "names: Preset shake has the name of a built-in preset (registry/motion/shake.ts). Give it another name.",
    ]);
  });

  it("refuses a preset item without its two files", async () => {
    await mkdir(path.join(dir, "registry/lib"), { recursive: true });
    await writeFile(path.join(dir, "registry/lib/helper.ts"), "export const a = 1;\n");
    const result = await checkRegistry(
      {
        ...manifest("drop-in"),
        items: [{ ...manifest("drop-in").items[0], files: ["registry/lib/helper.ts"] }],
      },
      directoryFiles(dir),
    );
    expect(result.problems.map((problem) => problem.message)).toEqual([
      "drop-in is a motion preset, so its files are drop-in.css and drop-in.ts.",
    ]);
  });

  it("reports a preset's raw durations on their own, by source file, and builds with a warning", async () => {
    await write("drop-in", {
      css: motionPresetCss("drop-in").replace(
        "var(--k-motion-duration, var(--duration-base))",
        "300ms",
      ),
      module: motionPresetModule("drop-in"),
    });
    const result = await checkRegistry(manifest("drop-in"), directoryFiles(dir));
    expect(result.problems).toEqual([]);
    expect(result.rawValues).toEqual([]);
    expect(result.presetDurations).toEqual([
      { preset: "drop-in", file: "registry/motion/drop-in.css", line: 14, text: "300ms", ms: 300 },
    ]);
    const built = await buildRegistry(manifest("drop-in"), { root: dir });
    expect(built.warnings).toEqual([
      "drop-in.css:14 uses 300ms. Use a duration token, such as --duration-base.",
    ]);
  });
});

describe("the motion package's test preset", () => {
  it('is the CSS written for a preset whose reduced form is "none"', async () => {
    const harness = await readFile(
      fileURLToPath(new URL("../../motion/e2e/harness/presets/nudge.css", import.meta.url)),
      "utf8",
    );
    expect(harness).toBe(motionPresetCss("nudge", "none"));
  });
});
