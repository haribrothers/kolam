import { describe, expect, it } from "vitest";
import {
  builtInLook,
  checkSeeThrough,
  generateCss,
  generateLookBlock,
  hintedFloat,
  type Look,
  lookHints,
  lookProblems,
  seeThroughLayers,
  tokens,
  withSeeThroughContrast,
} from "./index";
import { generateScopedThemeBlock } from "./theme-block";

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
    ]);
    expect(ruleBody(css, ['[data-backdrop="light"] [data-float]'])).toEqual([
      "--float-bg: rgb(255 255 255 / 0.52);",
      "--float-border-color: rgb(0 0 0 / 0.1);",
    ]);
    expect(ruleBody(css, ['[data-backdrop="busy"] [data-float]'])).toEqual([
      "--float-bg: color-mix(in oklab, var(--popover) 84%, transparent);",
      "--float-filter: blur(32px) saturate(140%);",
    ]);
  });

  it("keeps the default floating values without a hint: popover at 58%, 63% in dark", () => {
    const glass = withSeeThroughContrast(look("glass"));
    expect(glass.tokens["--float-bg"]).toBe("color-mix(in oklab, var(--popover) 58%, transparent)");
    expect(glass.tokens["--float-filter"]).toBe("blur(24px) saturate(180%)");
    expect(glass.darkTokens?.["--float-bg"]).toBe(
      "color-mix(in oklab, var(--popover) 63%, transparent)",
    );
  });

  it("gives controls under a dark hint the dark-mode tokens, and under a light hint the light ones", () => {
    const css = generateCss(tokens);
    const dark = ruleBody(css, [`:where(${hintedFloat("dark", true)})`]);
    const light = ruleBody(css, [`:where(${hintedFloat("light", true)})`]);
    expect(dark).toEqual(ruleBody(css, [':where([data-mode="dark"])']));
    expect(light).toEqual(ruleBody(css, [':where(:root, [data-mode="light"])']));
    expect(dark.length).toBeGreaterThan(20);
    // High contrast is light only, so hinted controls keep its values.
    expect(hintedFloat("dark", true)).toContain(':not([data-theme="high-contrast"] *)');
    // A scoped theme does the same inside its element.
    const scoped = generateScopedThemeBlock(tokens, "peacock");
    expect(scoped).toContain('[data-theme="peacock"] [data-backdrop="dark"] [data-float] {');
    expect(scoped).toContain('[data-theme="peacock"] [data-backdrop="light"] [data-float] {');
  });

  it("turns hinted controls solid in high contrast and with reduced transparency", () => {
    const css = generateLookBlock(look("glass"));
    const reset = [
      "--float-bg: initial;",
      "--float-filter: initial;",
      "--float-border-color: initial;",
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

  it("checks each hint over what it says is behind: black for dark, white for light", () => {
    const glass = look("glass");
    expect(checkSeeThrough(glass).filter((p) => p.hint)).toEqual([]);
    // A light tint under a dark hint fails: the dark-mode text is light too.
    const wrong: Look = {
      ...glass,
      hints: { ...glass.hints, dark: { "--float-bg": "rgb(255 255 255 / 0.6)" } },
    };
    const problems = checkSeeThrough(wrong).filter((p) => p.hint === "dark");
    expect(problems.length).toBeGreaterThan(0);
    expect(new Set(problems.map((p) => p.ground))).toEqual(new Set(["black"]));
    expect(new Set(problems.map((p) => p.mode))).toEqual(new Set(["dark"]));
    expect(problems[0]?.message).toMatch(/^Text on --float-bg \(data-backdrop="dark"\) at 60% /);
    // A dark tint under a light hint fails over white in light mode.
    const dim: Look = {
      ...glass,
      hints: { ...glass.hints, light: { "--float-bg": "rgb(0 0 0 / 0.6)" } },
    };
    const light = checkSeeThrough(dim).filter((p) => p.hint === "light");
    expect(new Set(light.map((p) => `${p.mode} ${p.ground}`))).toEqual(new Set(["light white"]));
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
      "glass's sunny hint sets --card-bg; hints set --float- tokens only.",
    ]);
  });
});
