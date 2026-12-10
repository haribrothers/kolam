import { describe, expect, it } from "vitest";
import {
  builtInLook,
  checkSeeThrough,
  generateCss,
  generateLookBlock,
  generateThemeBlock,
  hintTextTokens,
  type Look,
  lookHints,
  lookProblems,
  seeThroughLayers,
  tokens,
  withSeeThroughContrast,
} from "./index";
import { generateScopedThemeBlock } from "./theme-block";

/** sRGB relative luminance of an `rgb(r g b)` value. */
function luminance(value: string): number {
  const [r, g, b] = (/\d+ \d+ \d+/.exec(value)?.[0] ?? "0 0 0").split(" ").map((n) => {
    const c = Number(n) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

const look = (id: string): Look => {
  const found = builtInLook(tokens, id);
  if (!found) throw new Error(`no ${id} look`);
  return found;
};

/** The declarations of the first rule with exactly these selectors, at this indent. */
function ruleBody(css: string, selectors: string[], indent = ""): string[] {
  const head = selectors
    .map((s, i) => `${indent}${s}${i < selectors.length - 1 ? "," : " {"}`)
    .join("\n");
  const at = css.indexOf(`${head}\n`);
  if (at === -1) return [];
  const body = css.slice(at + head.length + 1);
  return body
    .slice(0, body.indexOf(`\n${indent}}`))
    .split("\n")
    .map((line) => line.trim());
}

const set = ':is([data-theme="high-contrast"], [data-transparency="reduce"])';

describe("US-TOK-21 glass floating controls take a tint that suits what is behind them", () => {
  it("writes each hint's values for the floating controls inside a marked region", () => {
    const css = generateLookBlock(look("glass"));
    expect(ruleBody(css, ['[data-backdrop="dark"] [data-float]'])).toEqual([
      "--float-bg: rgb(0 0 0 / 0.34);",
      "--float-border-color: rgb(255 255 255 / 0.18);",
      "--foreground: rgb(250 250 249);",
      "--muted-foreground: rgb(250 250 249 / 0.76);",
      "--hover: rgb(255 255 255 / 0.12);",
      "--muted: rgb(255 255 255 / 0.18);",
      "--muted-hover: rgb(255 255 255 / 0.24);",
      "--border: rgb(255 255 255 / 0.18);",
      "--ring: rgb(250 250 249);",
      "--focus-ring: 0 0 0 2px rgb(0 0 0), 0 0 0 4px rgb(250 250 249);",
    ]);
    expect(ruleBody(css, ['[data-backdrop="light"] [data-float]'])).toEqual([
      "--float-bg: rgb(255 255 255 / 0.52);",
      "--float-border-color: rgb(0 0 0 / 0.1);",
      "--foreground: rgb(24 24 27);",
      "--muted-foreground: rgb(24 24 27 / 0.72);",
      "--hover: rgb(0 0 0 / 0.06);",
      "--muted: rgb(0 0 0 / 0.1);",
      "--muted-hover: rgb(0 0 0 / 0.14);",
      "--border: rgb(0 0 0 / 0.12);",
      "--ring: rgb(24 24 27);",
      "--focus-ring: 0 0 0 2px rgb(255 255 255), 0 0 0 4px rgb(24 24 27);",
    ]);
    // Busy keeps the page's own text colours: it only turns the surface more solid.
    expect(ruleBody(css, ['[data-backdrop="busy"] [data-float]'])).toEqual([
      "--float-bg: color-mix(in oklab, var(--popover) 84%, transparent);",
      "--float-filter: blur(32px) saturate(140%);",
    ]);
  });

  it("takes the fixed text colours from the look's data, and only the allowed tokens", () => {
    const hints = look("glass").hints as Record<string, Record<string, string>>;
    for (const name of ["dark", "light"]) {
      const fixed = Object.keys(hints[name] ?? {}).filter((token) => !token.startsWith("--float-"));
      expect(fixed, name).toEqual([...hintTextTokens]);
    }
  });

  it("keeps the default floating values without a hint: popover at 58%, 63% in dark", () => {
    const glass = withSeeThroughContrast(look("glass"));
    expect(glass.tokens["--float-bg"]).toBe("color-mix(in oklab, var(--popover) 58%, transparent)");
    expect(glass.tokens["--float-filter"]).toBe("blur(24px) saturate(180%)");
    expect(glass.darkTokens?.["--float-bg"]).toBe(
      "color-mix(in oklab, var(--popover) 63%, transparent)",
    );
  });

  it("leaves the theme alone: only the Glass look block reads the hints", () => {
    expect(generateCss(tokens)).not.toContain("data-backdrop");
    expect(generateThemeBlock(tokens)).not.toContain("data-backdrop");
    expect(generateScopedThemeBlock(tokens, "peacock")).not.toContain("data-backdrop");
  });

  it("gives dark-hinted controls light text that passes 4.5:1 on the tint, and light-hinted dark", () => {
    const hints = withSeeThroughContrast(look("glass")).hints as Record<
      string,
      Record<string, string>
    >;
    // Black 34% over black is black; white 52% over white is white.
    expect(ratio(luminance(hints.dark?.["--foreground"] ?? ""), 0)).toBeGreaterThan(18);
    expect(ratio(luminance(hints.light?.["--foreground"] ?? ""), 1)).toBeGreaterThan(17);
    expect(checkSeeThrough(look("glass")).filter((p) => p.hint)).toEqual([]);
  });

  it("turns hinted controls solid in high contrast and with reduced transparency", () => {
    const css = generateLookBlock(look("glass"));
    // The surface empties to the solid popover, and the text takes the page's colours again.
    const reset = [
      "--float-bg: initial;",
      "--float-filter: initial;",
      "--float-border-color: initial;",
      ...hintTextTokens.map((name) => `${name}: inherit;`),
    ];
    expect(ruleBody(css, [`${set} [data-backdrop] [data-float]`])).toEqual(reset);
    const media = css.slice(
      css.indexOf("@media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {"),
    );
    expect(ruleBody(media, ["[data-backdrop] [data-float]"], "  ")).toEqual(reset);
    // The resets follow the hints, so they win at the same specificity.
    expect(css.indexOf("[data-backdrop] [data-float]")).toBeGreaterThan(
      css.indexOf('[data-backdrop="busy"] [data-float]'),
    );
  });

  it("ignores hints in every other look", () => {
    for (const id of ["brutal", "material", "enterprise"]) {
      expect(generateLookBlock(look(id)), id).not.toContain("data-backdrop");
    }
    expect(generateLookBlock(look("flat"))).toBe("");
  });

  it("checks each hint's own text over what it says is behind: black for dark, white for light", () => {
    const glass = look("glass");
    const hints = glass.hints as Record<string, Record<string, string>>;
    // A light tint under a dark hint fails: its fixed text is light too.
    const wrong: Look = {
      ...glass,
      hints: { ...hints, dark: { ...hints.dark, "--float-bg": "rgb(255 255 255 / 0.6)" } },
    };
    const problems = checkSeeThrough(wrong).filter((p) => p.hint === "dark");
    expect(problems.length).toBeGreaterThan(0);
    expect(new Set(problems.map((p) => p.ground))).toEqual(new Set(["black"]));
    expect(problems[0]?.message).toMatch(
      /^--foreground text on --float-bg \(data-backdrop="dark"\) at 60% over black /,
    );
    // Dark text under a light hint over a dark tint fails over white.
    const dim: Look = {
      ...glass,
      hints: { ...hints, light: { ...hints.light, "--float-bg": "rgb(0 0 0 / 0.6)" } },
    };
    const light = checkSeeThrough(dim).filter((p) => p.hint === "light");
    expect(new Set(light.map((p) => p.ground))).toEqual(new Set(["white"]));
    // Muted text is checked too: too faint fails.
    const faint: Look = {
      ...glass,
      hints: { ...hints, dark: { ...hints.dark, "--muted-foreground": "rgb(250 250 249 / 0.2)" } },
    };
    expect(
      checkSeeThrough(faint).some((p) => p.hint === "dark" && p.message.startsWith("--muted")),
    ).toBe(true);
  });

  it("checks the busy hint over the usual grounds, and raises it until text passes", () => {
    const glass = look("glass");
    const clear: Look = {
      ...glass,
      hints: {
        ...glass.hints,
        busy: { "--float-bg": "color-mix(in oklab, var(--popover) 20%, transparent)" },
      },
    };
    const problems = checkSeeThrough(clear).filter((p) => p.hint === "busy");
    expect(new Set(problems.map((p) => p.mode))).toEqual(new Set(["light", "dark"]));
    expect(problems.some((p) => p.ground === "black")).toBe(true);
    const fixed = withSeeThroughContrast(clear);
    expect(checkSeeThrough(fixed)).toEqual([]);
    const busy = lookHints(fixed).find(([name]) => name === "busy")?.[1] ?? {};
    const [layer] = seeThroughLayers(busy);
    // One value for both modes: the more solid one.
    expect(layer?.percent).toBeGreaterThan(20);
    const lower = { ...busy, "--float-bg": layer?.write((layer?.percent ?? 0) - 1) ?? "" };
    expect(
      checkSeeThrough({ ...fixed, hints: { ...fixed.hints, busy: lower } }).some(
        (p) => p.hint === "busy",
      ),
    ).toBe(true);
    expect(generateLookBlock(clear)).toContain(`--float-bg: ${busy["--float-bg"]};`);
  });

  it("reads rgb tints as see-through layers, so a dark tint can be raised", () => {
    const [layer] = seeThroughLayers({ "--float-bg": "rgb(0 0 0 / 0.34)" });
    expect(layer).toMatchObject({
      token: "--float-bg",
      source: "rgb",
      rgb: [0, 0, 0],
      percent: 34,
    });
    expect(layer?.write(41)).toBe("rgb(0 0 0 / 0.41)");
  });

  it("allows only the three hints, setting floating-control tokens", () => {
    const glass = look("glass");
    expect(lookProblems(tokens, glass)).toEqual([]);
    expect(
      lookProblems(tokens, {
        ...glass,
        hints: { ...glass.hints, sunny: { "--card-bg": "white" } },
      }),
    ).toEqual([
      "glass has the hint sunny; hints are dark, light, busy.",
      "glass's sunny hint sets --card-bg; hints set --float- tokens and fixed text colours only.",
    ]);
  });
});
