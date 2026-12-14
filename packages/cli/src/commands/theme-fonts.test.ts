import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Context } from "../context";
import { createOutput } from "../output";

// Built-in themes all use Geist today, so these tests give turmeric Inter and JetBrains Mono, and
// indigo a body font no package covers.
vi.mock("@kolamui/tokens", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@kolamui/tokens")>();
  const custom = structuredClone(actual.tokens);
  const seed = (id: string) => {
    const theme = custom.themes.builtIn.find((t) => t.id === id);
    if (!theme) throw new Error(`No theme ${id}`);
    return theme.seed;
  };
  seed("turmeric").font = { sans: "Inter", mono: "JetBrains Mono" };
  seed("indigo").font = { sans: "Papyrus", mono: "Geist Mono" };
  const files: Record<string, import("@kolamui/tokens").ThemeFile> = {
    ...actual.builtInThemeFiles,
    turmeric: actual.generateTheme(custom, "turmeric"),
    indigo: actual.generateTheme(custom, "indigo"),
  };
  const fileOf = (id: string) => files[id] ?? actual.themeFile(id);
  return {
    ...actual,
    builtInThemeFiles: files,
    themeFile: fileOf,
    generateThemeBlock: (
      tokens: import("@kolamui/tokens").Tokens,
      options: import("@kolamui/tokens").ThemeBlockOptions = {},
    ) => actual.generateThemeBlock(tokens, { ...options, file: fileOf(options.theme ?? "kolam") }),
  };
});

const installs: string[][] = [];
let installResult = true;
vi.mock("../project/package-manager", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../project/package-manager")>();
  return {
    ...actual,
    installPackages: (_root: string, _manager: string, packages: string[]) => {
      if (packages.length > 0) installs.push(packages);
      return Promise.resolve(installResult);
    },
  };
});

const { generateThemeBlock, tokens } = await import("@kolamui/tokens");
const { themeAdd } = await import("./theme");
const { init } = await import("./init");

const css = "src/app/globals.css";
const geist = ["@fontsource-variable/geist", "@fontsource-variable/geist-mono"];
// Every theme's heading and body stacks end with these, so a project made by init has them.
const noto = ["@fontsource-variable/noto-sans-devanagari", "@fontsource-variable/noto-sans-tamil"];
const notoStack = '"Noto Sans Devanagari Variable", "Noto Sans Tamil Variable"';
let dir: string;
let printed: string;

function context(json = false): Context {
  printed = "";
  const stream = { write: (text: string) => (printed += text) };
  return {
    cwd: dir,
    options: { yes: true },
    out: createOutput({ json, stdout: stream, stderr: stream }),
    env: {},
    interactive: false,
    version: "1.0.0",
  };
}

async function setUp(theme: string, packages: string[]): Promise<void> {
  await writeFile(
    path.join(dir, "kolam.json"),
    JSON.stringify({ primitives: "base-ui", theme, tailwind: { css } }),
  );
  await writeFile(
    path.join(dir, "package.json"),
    JSON.stringify({ dependencies: Object.fromEntries(packages.map((name) => [name, "^5"])) }),
  );
  await mkdir(path.join(dir, "src/app"), { recursive: true });
  const block = generateThemeBlock(tokens, { theme, style: "flat" });
  await writeFile(path.join(dir, css), `@import "tailwindcss";\n${block}`);
}

beforeEach(async () => {
  installs.length = 0;
  installResult = true;
  dir = await mkdtemp(path.join(tmpdir(), "kolam-theme-fonts-"));
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe("US-TOK-05 kolam theme add swaps the theme's fonts", () => {
  it("imports the new theme's fonts in place of the old ones", async () => {
    await setUp("kolam", [...geist, ...noto]);
    await themeAdd(context(), {}, ["turmeric"]);
    const after = await readFile(path.join(dir, css), "utf8");
    expect(after.split("\n").slice(0, 6)).toEqual([
      '@import "tailwindcss";',
      "/* kolam:theme turmeric */",
      '@import "@fontsource-variable/inter";',
      '@import "@fontsource-variable/jetbrains-mono";',
      ...noto.map((name) => `@import "${name}";`),
    ]);
    expect(after).not.toContain("@fontsource-variable/geist");
    // Long font stacks wrap as a formatter wraps them; compare them on one line.
    expect(after.replace(/,\n\s+/g, ", ")).toContain(
      `"Inter Variable", "Inter", ${notoStack}, system-ui, sans-serif`,
    );
  });

  it("installs the new fonts and names the old ones it leaves installed", async () => {
    await setUp("kolam", [...geist, ...noto]);
    const result = await themeAdd(context(), {}, ["turmeric"]);
    expect(installs).toEqual([
      ["@fontsource-variable/inter", "@fontsource-variable/jetbrains-mono"],
    ]);
    expect(printed).toContain(
      "✔ Installed @fontsource-variable/inter, @fontsource-variable/jetbrains-mono for turmeric's fonts",
    );
    expect(printed).toContain(
      "The theme no longer uses @fontsource-variable/geist, @fontsource-variable/geist-mono. They stay installed; remove them if nothing else needs them.",
    );
    expect(result).toEqual({
      theme: "turmeric",
      css,
      packages: ["@fontsource-variable/inter", "@fontsource-variable/jetbrains-mono"],
      unusedPackages: geist,
      backup: expect.stringMatching(/^\.kolam\/backup\//),
    });
  });

  it("names only the old packages the project has and the new theme doesn't use", async () => {
    await setUp("turmeric", ["@fontsource-variable/inter", ...geist, ...noto]);
    const result = await themeAdd(context(true), {}, ["kolam"]);
    expect(installs).toEqual([]);
    expect(result).toMatchObject({ packages: [], unusedPackages: ["@fontsource-variable/inter"] });
  });

  it("notes a font Kolam can't install instead of failing", async () => {
    await setUp("kolam", [...geist, ...noto]);
    const result = await themeAdd(context(), {}, ["indigo"]);
    expect(printed).toContain(
      `! indigo uses the font Papyrus, which Kolam can't install. Install it and load it in ${css} yourself.`,
    );
    const after = await readFile(path.join(dir, css), "utf8");
    expect(after).toContain(
      '/* kolam:theme indigo */\n@import "@fontsource-variable/geist-mono";\n',
    );
    expect(result).toMatchObject({
      packages: [],
      unusedPackages: ["@fontsource-variable/geist"],
    });
  });

  it("asks before replacing a block whose font imports were edited", async () => {
    await setUp("kolam", [...geist, ...noto]);
    const file = path.join(dir, css);
    const edited = (await readFile(file, "utf8")).replace(
      '@import "@fontsource-variable/geist";\n',
      "",
    );
    await writeFile(file, edited);
    await expect(themeAdd(context(), {}, ["turmeric"])).rejects.toMatchObject({
      code: "E_CONFIRM_REQUIRED",
    });
    expect(await readFile(file, "utf8")).toBe(edited);
    expect(installs).toEqual([]);
  });

  it("names the fonts a scoped theme needs and installs nothing", async () => {
    await setUp("kolam", [...geist, ...noto]);
    const result = await themeAdd(context(), { scoped: true }, ["turmeric"]);
    expect(installs).toEqual([]);
    expect(printed).toContain(
      `! turmeric uses the font Inter. Install @fontsource-variable/inter and add @import "@fontsource-variable/inter"; at the top of ${css}.`,
    );
    expect(printed).toContain(
      `! turmeric uses the font JetBrains Mono. Install @fontsource-variable/jetbrains-mono and add @import "@fontsource-variable/jetbrains-mono"; at the top of ${css}.`,
    );
    const after = await readFile(path.join(dir, css), "utf8");
    expect(after.slice(after.indexOf("/* kolam:theme-scoped turmeric */"))).not.toContain(
      "@import",
    );
    expect(result).toEqual({
      theme: "kolam",
      scoped: "turmeric",
      css,
      missingPackages: ["@fontsource-variable/inter", "@fontsource-variable/jetbrains-mono"],
      backup: expect.stringMatching(/^\.kolam\/backup\//),
    });
  });
});

describe("US-CLI-03 kolam init with a theme that uses other fonts", () => {
  async function nextApp(): Promise<void> {
    const files: Record<string, string> = {
      "package.json": JSON.stringify({
        dependencies: { next: "^16.0.0", react: "^19.0.0", "react-dom": "^19.0.0" },
        devDependencies: { tailwindcss: "^4.1.0", typescript: "^5.9.0" },
      }),
      "tsconfig.json": JSON.stringify({ compilerOptions: { paths: { "@/*": ["./src/*"] } } }),
      [css]: '@import "tailwindcss";\n',
    };
    for (const [file, content] of Object.entries(files)) {
      await mkdir(path.dirname(path.join(dir, file)), { recursive: true });
      await writeFile(path.join(dir, file), content);
    }
  }

  it("imports and installs that theme's font packages", async () => {
    await nextApp();
    const result = (await init(context(true), { theme: "turmeric", ai: false })) as {
      packages: string[];
    };
    const after = await readFile(path.join(dir, css), "utf8");
    expect(after.split("\n").slice(1, 6)).toEqual([
      "/* kolam:theme turmeric */",
      '@import "@fontsource-variable/inter";',
      '@import "@fontsource-variable/jetbrains-mono";',
      ...noto.map((name) => `@import "${name}";`),
    ]);
    const fonts = ["@fontsource-variable/inter", "@fontsource-variable/jetbrains-mono", ...noto];
    expect(installs).toEqual([["clsx", "tailwind-merge", "tailwind-variants", ...fonts]]);
    expect(result.packages).toEqual(["clsx", "tailwind-merge", "tailwind-variants", ...fonts]);
  });

  it("notes a font Kolam can't install and still finishes", async () => {
    await nextApp();
    await init(context(), { theme: "indigo", ai: false });
    expect(printed).toContain(
      `! indigo uses the font Papyrus, which Kolam can't install. Install it and load it in ${css} yourself.`,
    );
    expect(installs[0]).toContain("@fontsource-variable/geist-mono");
    expect(installs[0]).not.toContain("@fontsource-variable/geist");
    expect(printed).toContain("Done. Add your first component: npx kolamui add button");
  });
});
