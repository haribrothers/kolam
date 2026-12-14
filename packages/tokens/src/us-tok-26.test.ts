import { describe, expect, it } from "vitest";
import googleList from "../google-fonts.json" with { type: "json" };
import {
  findGoogleFamily,
  fontImports,
  fontPairings,
  fontStack,
  type GoogleFamily,
  generateCss,
  generateDesignTokens,
  generateTailwindTheme,
  generateTheme,
  generateThemeBlock,
  generateThemeFromSeed,
  googleFontLookup,
  pairingFonts,
  pairingSpec,
  staticWeights,
  themeFonts,
  tokens,
  withIndicFallbacks,
} from "./index";

const pairing = (id: string) => {
  const found = fontPairings.find((p) => p.id === id);
  if (!found) throw new Error(`No pairing ${id}`);
  return found;
};

/** The Noto fallbacks a heading or body stack ends with, before its generic families. */
const noto = '"Noto Sans Devanagari Variable", "Noto Sans Tamil Variable"';

/** The CSS with each long declaration back on one line, as it reads before a formatter wraps it. */
const unwrapped = (css: string) => css.replace(/:\n\s+/g, ": ").replace(/,\n\s+/g, ", ");

const rule = (css: string, selector: string) => {
  const at = css.indexOf(`\n${selector} {`);
  if (at === -1) return "";
  return css.slice(at + 1, css.indexOf("}", at) + 1);
};

describe("US-TOK-26 a heading font role", () => {
  it("writes --font-heading, falling back to the body font", () => {
    const css = generateCss(tokens);
    expect(css).toContain("--font-heading: var(--font-sans);");
    expect(generateTailwindTheme(tokens)).toContain("--font-heading: var(--font-heading);");
  });

  it("sets display and heading type in the heading font, and text and code in their own", () => {
    const css = generateCss(tokens);
    for (const name of ["display-xl", "display", "h1", "h2", "h3", "h4"]) {
      expect(rule(css, `.${name}`)).toContain("font-family: var(--font-heading);");
    }
    for (const name of ["lead", "body", "ui", "small", "caption"]) {
      expect(rule(css, `.${name}`)).toContain("font-family: var(--font-sans);");
    }
    expect(rule(css, ".code")).toContain("font-family: var(--font-mono);");
  });

  it("names the heading role as an alias of the body font in the design tokens", () => {
    const json = generateDesignTokens(tokens) as {
      fontFamily: Record<string, { $value: unknown }>;
    };
    expect(json.fontFamily.heading?.$value).toBe("{fontFamily.sans}");
  });

  it("writes a seed's heading font in the theme block, with its package imported", () => {
    const seed = {
      ...generateTheme(tokens, "kolam").seed,
      font: pairingFonts(pairing("editorial")),
    };
    expect(seed.font).toEqual({ heading: "Fraunces", sans: "Inter", mono: "JetBrains Mono" });
    const file = generateThemeFromSeed(tokens, seed);
    expect(file.fonts.heading).toBe(`"Fraunces Variable", "Fraunces", ${noto}, ui-serif, serif`);
    const block = generateThemeBlock(tokens, { file });
    expect(block.split("\n").slice(1, 6)).toEqual([
      '@import "@fontsource-variable/fraunces";',
      '@import "@fontsource-variable/inter";',
      '@import "@fontsource-variable/jetbrains-mono";',
      '@import "@fontsource-variable/noto-sans-devanagari";',
      '@import "@fontsource-variable/noto-sans-tamil";',
    ]);
    expect(unwrapped(block)).toContain(
      `--k-font-heading: "Fraunces Variable", "Fraunces", ${noto}, ui-serif, serif;`,
    );
    expect(unwrapped(block)).toContain(
      `--k-font-sans: "Inter Variable", "Inter", ${noto}, system-ui, sans-serif;`,
    );
    expect(block).toContain("--font-heading: var(--k-font-heading);");
  });

  it("keeps headings on the body font when the seed names no heading font", () => {
    const file = generateThemeFromSeed(tokens, {
      ...generateTheme(tokens, "kolam").seed,
      font: { sans: "Inter", mono: "Geist Mono" },
    });
    expect(file.fonts.heading).toBeUndefined();
    expect(generateThemeBlock(tokens, { file })).toContain("--k-font-heading: var(--font-sans);");
  });

  it("lists the heading font's package first and each package once", () => {
    expect(
      themeFonts({ font: pairingFonts(pairing("product")), indic: "off" }).packages,
    ).toHaveLength(2);
    expect(fontImports({ font: pairingFonts(pairing("newsroom")), indic: "off" })).toEqual([
      '@import "@fontsource-variable/newsreader";',
      '@import "@fontsource-variable/inter";',
      '@import "@fontsource-variable/geist-mono";',
    ]);
  });

  it("keeps a built-in theme's colours when only its fonts change", () => {
    for (const id of ["kolam", "high-contrast", "peacock"]) {
      const theme = generateTheme(tokens, id);
      const file = generateThemeFromSeed(tokens, {
        ...theme.seed,
        font: { heading: "Fraunces", sans: "Inter", mono: "JetBrains Mono" },
      });
      expect(file.id).toBe("local:custom");
      expect(file.tokens).toEqual(theme.tokens);
      expect(file.modes).toBe(theme.modes);
    }
  });

  it("ends a static font's stack with its own name and a serif with serif generics", () => {
    expect(fontStack("Hind", tokens.type.families.sans as string)).toBe(
      '"Hind", system-ui, sans-serif',
    );
    expect(fontStack("Newsreader", tokens.type.families.sans as string)).toBe(
      '"Newsreader Variable", "Newsreader", ui-serif, serif',
    );
  });

  it("writes a pairing as heading/body/code ids", () => {
    expect(pairingSpec(pairing("editorial"))).toBe("fraunces/inter/jetbrains-mono");
  });
});

describe("US-TOK-26 a family outside the curated fonts, from the Google Fonts list", () => {
  const list = googleList as GoogleFamily[];
  const lookup = googleFontLookup(list);
  const kolamSeed = generateTheme(tokens, "kolam").seed;

  it("records every Google family with its Fontsource package and a static family's weights", () => {
    expect(list.length).toBeGreaterThan(1500);
    expect(findGoogleFamily(list, "rajdhani")).toMatchObject({
      family: "Rajdhani",
      fontsource: "rajdhani",
      variable: false,
      weights: [400, 500, 600, 700],
    });
    expect(findGoogleFamily(list, "Exo 2")?.fontsource).toBe("exo-2");
    expect(findGoogleFamily(list, "Papyrus")).toBeUndefined();
    for (const family of list.filter((item) => item.fontsource && !item.variable)) {
      expect(family.weights?.length, family.family).toBeGreaterThan(0);
    }
  });

  it("loads a static family's type-scale weights, or the one closest to regular", () => {
    expect(staticWeights([100, 300, 400, 500, 700, 900])).toEqual([400, 500, 700]);
    expect(staticWeights([300])).toEqual([300]);
    expect(staticWeights([200, 800])).toEqual([200]);
  });

  it("installs a variable family from @fontsource-variable and a static one by weight", () => {
    expect(lookup("Playfair Display")).toMatchObject({
      package: "@fontsource-variable/playfair-display",
      imports: ["@fontsource-variable/playfair-display"],
      variable: true,
      category: "serif",
    });
    expect(lookup("Kalam")).toMatchObject({
      package: "@fontsource/kalam",
      imports: ["@fontsource/kalam/400.css", "@fontsource/kalam/700.css"],
      variable: false,
    });
    expect(lookup("Kalam")?.category).toBeUndefined();
    expect(lookup("Papyrus")).toBeUndefined();
  });

  it("writes the family's stack and imports with the lookup, and names it unknown without", () => {
    const font = { heading: "Playfair Display", sans: "Rajdhani", mono: "Geist Mono" };
    const seed = { ...kolamSeed, font };
    const file = generateThemeFromSeed(tokens, seed, { fonts: lookup });
    expect(
      file.fonts.heading?.startsWith('"Playfair Display Variable", "Playfair Display", '),
    ).toBe(true);
    expect(file.fonts.heading?.endsWith("ui-serif, serif")).toBe(true);
    expect(file.fonts.sans.startsWith('"Rajdhani", ')).toBe(true);
    const block = generateThemeBlock(tokens, { file, fonts: lookup });
    expect(block).toContain('@import "@fontsource-variable/playfair-display";');
    expect(block).toContain('@import "@fontsource/rajdhani/400.css";');
    expect(block).toContain('@import "@fontsource/rajdhani/700.css";');
    expect(themeFonts(seed, lookup).unknown).toEqual([]);
    expect(themeFonts(seed).unknown).toEqual(["Playfair Display", "Rajdhani"]);
  });
});

describe("US-TOK-26 Noto fallbacks for Devanagari and Tamil", () => {
  const kolamSeed = generateTheme(tokens, "kolam").seed;
  const packages = (seed: Parameters<typeof themeFonts>[0]) =>
    themeFonts(seed).packages.map((font) => font.package);

  it("ends the heading and body stacks with both fallbacks, before the generic families", () => {
    expect(tokens.type.families.sans).toBe(
      `"Geist Variable", "Geist", ${noto}, system-ui, sans-serif`,
    );
    for (const id of ["kolam", "peacock", "high-contrast"]) {
      expect(generateTheme(tokens, id).fonts.sans, id).toBe(tokens.type.families.sans);
    }
    expect(generateTheme(tokens, "kolam").fonts.mono).not.toContain("Noto");
    const block = generateThemeBlock(tokens, { theme: "kolam" });
    expect(unwrapped(block)).toContain(
      `--k-font-sans: "Geist Variable", "Geist", ${noto}, system-ui`,
    );
    expect(block).toContain('@import "@fontsource-variable/noto-sans-devanagari";');
    expect(block).toContain('@import "@fontsource-variable/noto-sans-tamil";');
  });

  it("leaves a script's fallback out of a role whose font covers that script", () => {
    // Mukta has Devanagari, Anek Tamil has Tamil: each role keeps only the other script's fallback.
    const seed = {
      ...kolamSeed,
      font: { heading: "Anek Tamil", sans: "Mukta", mono: "Geist Mono" },
    };
    const file = generateThemeFromSeed(tokens, seed);
    expect(file.fonts.sans).toBe('"Mukta", "Noto Sans Tamil Variable", system-ui, sans-serif');
    expect(file.fonts.heading).toBe(
      '"Anek Tamil Variable", "Anek Tamil", "Noto Sans Devanagari Variable", system-ui, sans-serif',
    );
    expect(packages(seed)).toEqual([
      "@fontsource-variable/anek-tamil",
      "@fontsource/mukta",
      "@fontsource-variable/geist-mono",
      "@fontsource-variable/noto-sans-devanagari",
      "@fontsource-variable/noto-sans-tamil",
    ]);
    // When both roles cover Devanagari, its fallback isn't installed at all.
    const devanagari = {
      ...kolamSeed,
      font: { heading: "Hind", sans: "Mukta", mono: "Geist Mono" },
    };
    expect(packages(devanagari)).not.toContain("@fontsource-variable/noto-sans-devanagari");
    expect(packages(devanagari)).toContain("@fontsource-variable/noto-sans-tamil");
  });

  it("drops the fallbacks and their packages with indic off", () => {
    const seed = { ...kolamSeed, indic: "off" as const };
    const file = generateThemeFromSeed(tokens, seed);
    expect(file.fonts.sans).toBe('"Geist Variable", "Geist", system-ui, sans-serif');
    expect(packages(seed)).toEqual([
      "@fontsource-variable/geist",
      "@fontsource-variable/geist-mono",
    ]);
    const block = generateThemeBlock(tokens, { file });
    expect(block).not.toContain("Noto");
    expect(generateThemeFromSeed(tokens, { ...seed, indic: "on" }).fonts.sans).toBe(
      tokens.type.families.sans,
    );
  });

  it("adds a fallback once, keeping a stack's own names first", () => {
    expect(withIndicFallbacks('"X", serif', "X")).toBe(`"X", ${noto}, serif`);
    expect(withIndicFallbacks(`"X", ${noto}, serif`, "X")).toBe(`"X", ${noto}, serif`);
    expect(withIndicFallbacks('"X"', "X")).toBe(`"X", ${noto}`);
  });
});

describe("Devanagari and Tamil text", () => {
  const css = generateCss(tokens);

  it("drops inherited letter-spacing under :lang(hi), :lang(mr) and :lang(ta)", () => {
    expect(rule(css, ":where(:lang(hi), :lang(mr), :lang(ta))")).toContain("letter-spacing: 0;");
  });

  it("gives every tracked or tight type style letter-spacing 0 and line height 1.4", () => {
    for (const group of tokens.type.groups) {
      for (const style of group.styles) {
        const indic = rule(css, `.${style.name}:is(:lang(hi), :lang(mr), :lang(ta))`);
        const size = Number.parseFloat(style.fontSize);
        const ratio =
          typeof style.lineHeight === "number"
            ? style.lineHeight
            : Number.parseFloat(style.lineHeight) / size;
        if (ratio < 1.4) expect(indic, style.name).toContain("line-height: 1.4;");
        else expect(indic, style.name).not.toContain("line-height");
        if (style.letterSpacing && Number.parseFloat(style.letterSpacing) !== 0) {
          expect(indic, style.name).toContain("letter-spacing: 0;");
        }
      }
    }
  });

  it("carries the same rules into a project's theme block", () => {
    expect(generateThemeBlock(tokens, { theme: "kolam" })).toContain(
      ".h1:is(:lang(hi), :lang(mr), :lang(ta)) {",
    );
  });
});
