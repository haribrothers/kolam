import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { motionPresetCss, motionPresetModule } from "@kolamui/registry";
import { kolamJson } from "@kolamui/schema";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { nearestDurationToken } from "../author/suggest";
import { createProgram } from "../program";
import { cliReference } from "../reference";
import { addImport, hasImport, importSpecifier, removeImport } from "./css-import";
import { checkPresets, durationWarning, presetFolder, readProjectPresets } from "./presets";

const fixture = (file: string) =>
  readFile(
    fileURLToPath(new URL(`../../../testing/fixtures/motion-preset/${file}`, import.meta.url)),
    "utf8",
  );

describe("US-MOT-14 importing a preset's CSS", () => {
  it("writes the path from the CSS file to the preset", () => {
    expect(importSpecifier("src/app/globals.css", "src/lib/motion/drop-in.css")).toBe(
      "../lib/motion/drop-in.css",
    );
    expect(importSpecifier("app/globals.css", "lib/motion/drop-in.css")).toBe(
      "../lib/motion/drop-in.css",
    );
    expect(importSpecifier("src/index.css", "src/lib/motion/drop-in.css")).toBe(
      "./lib/motion/drop-in.css",
    );
  });

  it("adds the import after the file's last import, before every other rule", () => {
    const css =
      '@import "tailwindcss";\n@import "@fontsource-variable/geist";\n/* kolam:theme kolam */\n:root {\n  --accent: red;\n}\n';
    expect(addImport(css, "./lib/motion/drop-in.css")).toBe(
      '@import "tailwindcss";\n@import "@fontsource-variable/geist";\n@import "./lib/motion/drop-in.css";\n/* kolam:theme kolam */\n:root {\n  --accent: red;\n}\n',
    );
  });

  it("puts it at the top of a file with no imports, and after an import with no line break", () => {
    expect(addImport(":root {}\n", "./motion/a.css")).toBe('@import "./motion/a.css";\n:root {}\n');
    expect(addImport('@import "tailwindcss";', "./motion/a.css")).toBe(
      '@import "tailwindcss";\n@import "./motion/a.css";\n',
    );
    expect(addImport("", "./motion/a.css")).toBe('@import "./motion/a.css";\n');
  });

  it("is idempotent: a file that imports it already comes back unchanged", () => {
    const once = addImport('@import "tailwindcss";\n', "../lib/motion/drop-in.css");
    expect(addImport(once, "../lib/motion/drop-in.css")).toBe(once);
    expect(once.match(/drop-in\.css/g)).toHaveLength(1);
    // However the person wrote it.
    for (const written of [
      "@import '../lib/motion/drop-in.css';\n",
      '@import url("../lib/motion/drop-in.css");\n',
      '  @import "../lib/motion/drop-in.css" layer(motion);\n',
    ]) {
      expect(hasImport(written, "../lib/motion/drop-in.css"), written).toBe(true);
      expect(addImport(written, "../lib/motion/drop-in.css")).toBe(written);
    }
    expect(hasImport('@import "lib/motion/drop-in.css";\n', "./lib/motion/drop-in.css")).toBe(true);
  });

  it("doesn't take another preset's import, or one in a comment, for this one", () => {
    const css = '@import "tailwindcss";\n@import "../lib/motion/drop-in-2.css";\n';
    expect(hasImport(css, "../lib/motion/drop-in.css")).toBe(false);
    expect(
      hasImport('/* @import "../lib/motion/drop-in.css"; */\n', "../lib/motion/drop-in.css"),
    ).toBe(false);
    expect(addImport(css, "../lib/motion/drop-in.css")).toBe(
      `${css}@import "../lib/motion/drop-in.css";\n`,
    );
  });

  it("keeps a file's Windows line endings", () => {
    const css = '@import "tailwindcss";\r\n:root {\r\n}\r\n';
    expect(addImport(css, "./motion/a.css")).toBe(
      '@import "tailwindcss";\r\n@import "./motion/a.css";\r\n:root {\r\n}\r\n',
    );
  });

  it("removes the import again, and only that one", () => {
    const css = '@import "tailwindcss";\n@import "./motion/a.css";\n@import "./motion/b.css";\n';
    expect(removeImport(css, "./motion/a.css")).toBe(
      '@import "tailwindcss";\n@import "./motion/b.css";\n',
    );
    expect(removeImport(css, "./motion/c.css")).toBe(css);
    expect(removeImport(addImport(":root {}\r\n", "./motion/a.css"), "./motion/a.css")).toBe(
      ":root {}\r\n",
    );
  });
});

describe("US-MOT-14 kolam check on a project's presets", () => {
  let dir: string;
  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), "kolam-presets-"));
    await mkdir(path.join(dir, "src/lib/motion"), { recursive: true });
    await writeFile(
      path.join(dir, "tsconfig.json"),
      JSON.stringify({ compilerOptions: { paths: { "@/*": ["./src/*"] } } }),
    );
  });
  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });
  const config = kolamJson.parse({ tailwind: { css: "src/app/globals.css" } });
  const write = (file: string, content: string) =>
    writeFile(path.join(dir, "src/lib/motion", file), content);

  it("finds the motion folder inside aliases.lib", async () => {
    expect(await presetFolder(dir, config)).toBe("src/lib/motion");
    expect(
      await presetFolder(dir, kolamJson.parse({ ...config, aliases: { lib: "@/shared/lib" } })),
    ).toBe("src/shared/lib/motion");
  });

  it("reads every preset by name, CSS and type file together", async () => {
    await write("drop-in.css", motionPresetCss("drop-in"));
    await write("drop-in.ts", motionPresetModule("drop-in"));
    await write(
      "wobble.ts",
      'defineMotionPreset({ name: "wobble", spring: "bouncy", from: {} });\n',
    );
    await write("notes.md", "not a preset");
    const presets = await readProjectPresets(dir, "src/lib/motion");
    expect(presets.map((preset) => [preset.name, preset.css?.file, preset.module?.file])).toEqual([
      ["drop-in", "src/lib/motion/drop-in.css", "src/lib/motion/drop-in.ts"],
      ["wobble", undefined, "src/lib/motion/wobble.ts"],
    ]);
    expect(await readProjectPresets(dir, "src/lib/nowhere")).toEqual([]);
  });

  it("gives each rule its line: no reduced form, a raw duration, a built-in name", async () => {
    await write("drop-in.css", motionPresetCss("drop-in"));
    await write("drop-in.ts", motionPresetModule("drop-in"));
    const written = motionPresetCss("slide-down");
    await write(
      "slide-down.css",
      written
        .slice(0, written.indexOf("/* Reduced motion"))
        .replace("var(--k-motion-duration, var(--duration-base))", "300ms"),
    );
    await write("slide-down.ts", motionPresetModule("slide-down"));
    await write("shake.css", motionPresetCss("shake"));
    await write("shake.ts", motionPresetModule("shake"));
    const checks = checkPresets(await readProjectPresets(dir, "src/lib/motion"));
    expect(checks.presets).toEqual(["drop-in", "shake", "slide-down"]);
    expect(checks.errors).toEqual([
      "Preset shake has the name of a built-in preset (src/lib/motion/shake.ts). Give it another name.",
      "Preset slide-down has no reduced-motion form.",
    ]);
    expect(checks.warnings).toEqual(["slide-down.css:14 uses 300ms. Use --duration-slow."]);
  });

  it("names the nearest duration token, shorter or longer", () => {
    expect(nearestDurationToken(300)).toBe("duration-slow");
    expect(nearestDurationToken(250)).toBe("duration-base");
    expect(nearestDurationToken(130)).toBe("duration-fast");
    expect(nearestDurationToken(450)).toBe("duration-slower");
    expect(nearestDurationToken(1)).toBe("duration-fast");
    expect(
      durationWarning({ preset: "a", file: "lib/motion/a.css", line: 3, text: "0.3s", ms: 300 }),
    ).toBe("a.css:3 uses 0.3s. Use --duration-slow.");
  });
});

describe("US-MOT-14 the command and its reference data", () => {
  it("has kolam motion new <name> with --dry-run", () => {
    const motion = createProgram("1.0.0").commands.find((command) => command.name() === "motion");
    const create = motion?.commands.find((command) => command.name() === "new");
    expect(create?.registeredArguments.map((argument) => argument.name())).toEqual(["name"]);
    expect(create?.registeredArguments[0]?.required).toBe(true);
    expect(create?.options.map((option) => option.long)).toEqual(["--dry-run"]);
  });

  it("gives the docs the files as written and the check's own lines", async () => {
    const { motionPreset, commands } = await cliReference();
    expect(commands.map((command) => command.name)).toContain("motion new");
    expect(motionPreset.command).toBe("npx kolamui motion new drop-in");
    expect(motionPreset.files).toEqual([
      { name: "drop-in.css", content: await fixture("drop-in.css") },
      { name: "drop-in.ts", content: await fixture("drop-in.ts") },
    ]);
    expect(motionPreset.check).toEqual({
      command: "npx kolamui check",
      preset: "slide-down",
      errors: ["Preset slide-down has no reduced-motion form."],
      warnings: ["slide-down.css:14 uses 300ms. Use --duration-slow."],
    });
  });
});
