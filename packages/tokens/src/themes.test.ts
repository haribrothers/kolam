import { readFile } from "node:fs/promises";
import { hexToOklch } from "@kolamui/color";
import { describe, expect, it } from "vitest";
import {
  freeThemeIds,
  generateScopedThemeBlock,
  generateTheme,
  generateThemeBlock,
  generateThemeFromSeed,
  type ThemeFile,
  tokens,
} from "./index";
import type { Tokens } from "./types";

const fixed = /^(danger|success|warning|info|chart|code|media)(-|$)/;
const themes = Object.fromEntries(freeThemeIds().map((id) => [id, generateTheme(tokens, id)]));
const theme = (id: string) => themes[id] as ThemeFile;

describe("generateTheme", () => {
  it("covers the six free themes with a value for every colour token in each mode", () => {
    expect(freeThemeIds()).toEqual([
      "kolam",
      "neutral",
      "turmeric",
      "peacock",
      "indigo",
      "high-contrast",
    ]);
    for (const [id, file] of Object.entries(themes)) {
      const modes = file.modes === "light+dark" ? ["light", "dark"] : [file.modes];
      for (const token of tokens.color.tokens) {
        for (const mode of modes) {
          expect(
            file.tokens[token.name]?.[mode as "light"]?.value,
            `${id} ${token.name} ${mode}`,
          ).toBeTruthy();
        }
      }
    }
  });

  it("reproduces the token file for kolam", () => {
    for (const token of tokens.color.tokens) {
      expect(theme("kolam").tokens[token.name]?.light?.value).toBe(token.value.light);
      expect(theme("kolam").tokens[token.name]?.dark?.value).toBe(token.value.dark);
      if (token.value.contrast)
        expect(theme("kolam").tokens[token.name]?.contrast?.value).toBe(token.value.contrast);
    }
  });

  it("makes high-contrast the kolam light values with the contrast column applied", () => {
    expect(theme("high-contrast").modes).toBe("light");
    for (const token of tokens.color.tokens) {
      expect(theme("high-contrast").tokens[token.name]).toEqual({
        light: expect.objectContaining({ value: token.value.contrast ?? token.value.light }),
      });
    }
  });

  it("puts turmeric's seed at accent 500 and moves vermilion refs onto the accent ramp", () => {
    const turmeric = theme("turmeric");
    expect(turmeric.families.accent?.["500"]).toBe("#E8A317");
    for (const token of tokens.color.tokens) {
      const ref = token.ref?.light;
      if (!ref?.startsWith("vermilion.") || fixed.test(token.name) || token.check) continue;
      if (
        ["primary", "primary-hover", "primary-foreground", "accent-foreground"].includes(token.name)
      )
        continue;
      expect(turmeric.tokens[token.name]?.light?.ref, token.name).toBe(
        ref.replace("vermilion", "accent"),
      );
    }
  });

  it("moves peacock's stone refs onto its slate neutral family", () => {
    const peacock = theme("peacock");
    const neutral = peacock.families.neutral as Record<string, string>;
    expect(hexToOklch(neutral["500"] as string).h).toBeCloseTo(257, -1);
    for (const token of tokens.color.tokens) {
      const ref = token.ref?.light;
      if (!ref?.startsWith("stone.") || fixed.test(token.name) || token.check) continue;
      if (
        ["primary", "primary-hover", "primary-foreground", "accent-foreground"].includes(token.name)
      )
        continue;
      expect(peacock.tokens[token.name]?.light?.ref, token.name).toBe(
        ref.replace("stone", "neutral"),
      );
    }
  });

  it("keeps status, chart, code and media values from kolam in every theme", () => {
    for (const [id, file] of Object.entries(themes)) {
      if (id === "high-contrast") continue;
      for (const token of tokens.color.tokens.filter((t) => fixed.test(t.name))) {
        expect(file.tokens[token.name]?.light?.value, `${id} ${token.name}`).toBe(
          token.value.light,
        );
      }
    }
  });

  it("stops and names the token, ground and ratio when the contrast gate can't be met", () => {
    const strict = structuredClone(tokens) as Tokens;
    const accentText = strict.color.tokens.find((t) => t.name === "accent-text");
    if (accentText?.check) accentText.check.min.light = 25;
    expect(() => generateTheme(strict, "turmeric")).toThrow(
      /^Theme "turmeric": accent-text is [\d.]+:1 on background in light, below 25:1\.$/,
    );
  });

  it("takes the radius row of the seed's radius", () => {
    expect(generateTheme(tokens, "mehendi").radius).toEqual(tokens.radius.settings.lg);
  });

  it("matches the committed theme files", async () => {
    for (const id of freeThemeIds()) {
      const committed = JSON.parse(
        await readFile(new URL(`../themes/${id}.json`, import.meta.url), "utf8"),
      );
      expect(
        committed,
        `themes/${id}.json drifted from its seed; run pnpm --filter @kolamui/tokens themes`,
      ).toEqual(theme(id));
    }
  });
});

/** The CSS with each long declaration back on one line, as it reads before a formatter wraps it. */
const unwrapped = (css: string) => css.replace(/:\n\s+/g, ": ").replace(/,\n\s+/g, ", ");

describe("theme blocks", () => {
  it("writes a theme's values on :root so no data-theme is needed", () => {
    const block = generateThemeBlock(tokens, { theme: "turmeric" });
    expect(block.startsWith("/* kolam:theme turmeric */\n")).toBe(true);
    expect(block).toContain("--font-sans: var(--k-font-sans);");
    expect(unwrapped(block)).toContain(
      '--k-font-sans: "Geist Variable", "Geist", "Noto Sans Devanagari Variable", "Noto Sans Tamil Variable", system-ui, sans-serif;',
    );
    expect(block).toContain("--k-accent-500: #e8a317;");
    expect(block).toContain("--accent: var(--k-accent-500);");
    expect(block).not.toContain('[data-theme="high-contrast"]');
  });

  it("uses the project's radius over the theme's", () => {
    expect(generateThemeBlock(tokens, { theme: "turmeric", radius: "lg" })).toContain(
      "--k-radius-md: 12px;",
    );
    expect(generateThemeBlock(tokens, { theme: "turmeric" })).toContain("--k-radius-md: 8px;");
  });

  it("US-TOK-05 starts by importing the packages that load the theme's fonts", () => {
    for (const id of freeThemeIds()) {
      const lines = generateThemeBlock(tokens, { theme: id }).split("\n");
      expect(lines.slice(0, 6), id).toEqual([
        `/* kolam:theme ${id} */`,
        '@import "@fontsource-variable/geist";',
        '@import "@fontsource-variable/geist-mono";',
        '@import "@fontsource-variable/noto-sans-devanagari";',
        '@import "@fontsource-variable/noto-sans-tamil";',
        expect.not.stringMatching(/@import/),
      ]);
    }
  });

  it("US-TOK-05 imports a theme's own fonts and names them in the font stacks", () => {
    const custom = structuredClone(tokens) as Tokens;
    const seed = custom.themes.builtIn.find((t) => t.id === "peacock")?.seed;
    if (!seed) throw new Error("peacock has no seed");
    seed.font = { sans: "Hind", mono: "JetBrains Mono" };
    const block = generateThemeBlock(custom, { file: generateTheme(custom, "peacock") });
    expect(block.split("\n").slice(0, 7)).toEqual([
      "/* kolam:theme peacock */",
      '@import "@fontsource/hind/400.css";',
      '@import "@fontsource/hind/500.css";',
      '@import "@fontsource/hind/600.css";',
      '@import "@fontsource/hind/700.css";',
      '@import "@fontsource-variable/jetbrains-mono";',
      '@import "@fontsource-variable/noto-sans-tamil";',
    ]);
    expect(block).not.toContain("@fontsource-variable/geist");
    expect(block).toContain(
      '--k-font-sans: "Hind", "Noto Sans Tamil Variable", system-ui, sans-serif;',
    );
    expect(block).toContain(
      '--k-font-mono: "JetBrains Mono Variable", "JetBrains Mono", ui-monospace, monospace;',
    );
  });

  it("US-TOK-05 imports each font package once and skips fonts it can't install", () => {
    const custom = structuredClone(tokens) as Tokens;
    const seed = custom.themes.builtIn.find((t) => t.id === "indigo")?.seed;
    if (!seed) throw new Error("indigo has no seed");
    seed.font = { sans: "Inter", mono: "Inter" };
    seed.indic = "off";
    const imports = (block: string) => block.split("\n").filter((l) => l.startsWith("@import"));
    expect(imports(generateThemeBlock(custom, { file: generateTheme(custom, "indigo") }))).toEqual([
      '@import "@fontsource-variable/inter";',
    ]);
    seed.font = { sans: "Papyrus", mono: "Geist Mono" };
    expect(imports(generateThemeBlock(custom, { file: generateTheme(custom, "indigo") }))).toEqual([
      '@import "@fontsource-variable/geist-mono";',
    ]);
  });

  it("gives scoped blocks no imports, since they sit below other rules", () => {
    expect(generateScopedThemeBlock(tokens, "peacock")).not.toContain("@import");
  });

  it("scopes a theme to [data-theme] with its own light and dark values", () => {
    const block = generateScopedThemeBlock(tokens, "peacock");
    expect(block).toContain('[data-theme="peacock"] {');
    expect(block).toContain("--k-accent-500: #1f8f8c;");
    expect(block).toContain('[data-mode="dark"] [data-theme="peacock"]');
  });
});

describe("generateThemeFromSeed", () => {
  it("expands a custom seed by the built-in rule: a seed equal to peacock's gives peacock's values", () => {
    const peacock = theme("peacock");
    const custom = generateThemeFromSeed(tokens, peacock.seed);
    expect(custom.id).toBe("local:custom");
    expect(custom.name).toBe("Custom");
    expect(custom.tokens).toEqual(peacock.tokens);
    expect(custom.families).toEqual(peacock.families);
  });

  it("puts a new accent at accent 500 and keeps every contrast check passing", () => {
    const custom = generateThemeFromSeed(tokens, {
      ...theme("kolam").seed,
      accent: "#2F6FB0",
      primary: "accent",
    });
    expect(custom.families.accent?.["500"]?.toLowerCase()).toBe("#2f6fb0");
    expect(custom.tokens.primary?.light?.ref).toBe("accent.900");
  });

  it("refuses a seed it can't expand, saying what to use", () => {
    const seed = theme("kolam").seed;
    expect(() => generateThemeFromSeed(tokens, { ...seed, accent: "blue" })).toThrow(
      "six-digit hex colour",
    );
    expect(() => generateThemeFromSeed(tokens, { ...seed, neutral: "sand" })).toThrow(
      "stone, zinc, slate, tinted",
    );
    expect(() => generateThemeFromSeed(tokens, { ...seed, primary: "brand" })).toThrow(
      "neutral or accent",
    );
  });
});
