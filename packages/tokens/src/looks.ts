import { builtInThemeFiles } from "./theme-block";
import type { Look, Tokens } from "./types";

/** The built-in looks, in the order they are offered. `flat` is the default and sets nothing. */
export const builtInLookIds = ["flat", "glass", "brutal", "material", "enterprise"] as const;
export type BuiltInLookId = (typeof builtInLookIds)[number];

export function isBuiltInLook(value: unknown): value is BuiltInLookId {
  return typeof value === "string" && (builtInLookIds as readonly string[]).includes(value);
}

/** A built-in look's data, or undefined for an id that isn't one. */
export function builtInLook(tokens: Tokens, id: string): Look | undefined {
  return tokens.looks.items.find((look) => look.id === id);
}

/** The comment lines around the look block `kolam theme set look=` manages. */
export function lookBlockStart(look: string): string {
  return `/* kolam:look ${look} */`;
}
export const lookBlockEnd = "/* kolam:look end */";

/** The comment lines around a `--scoped` look block, one per look. */
export function scopedLookBlockStart(look: string): string {
  return `/* kolam:look-scoped ${look} */`;
}
export const scopedLookBlockEnd = "/* kolam:look-scoped end */";

/** Finds the project's look block in a CSS file: its look id and where it starts and ends. */
export function findLookBlock(css: string): { look: string; start: number; end: number } | null {
  const start = /\/\* kolam:look ([\w:@/-]+) \*\//.exec(css);
  if (!start || start[1] === "end") return null;
  const endAt = css.indexOf(lookBlockEnd, start.index);
  if (endAt === -1) return null;
  return { look: start[1] as string, start: start.index, end: endAt + lookBlockEnd.length };
}

/** Finds the scoped block of one look. */
export function findScopedLookBlock(
  css: string,
  look: string,
): { start: number; end: number } | null {
  const start = css.indexOf(scopedLookBlockStart(look));
  if (start === -1) return null;
  const end = css.indexOf(scopedLookBlockEnd, start);
  return end === -1 ? null : { start, end: end + scopedLookBlockEnd.length };
}

/**
 * Every token a look may set: the look-wide tokens, each component token and the motion moments,
 * so a look can change how components move as well as how they look.
 */
export function lookTokenNames(tokens: Tokens): Set<string> {
  const names = new Set(tokens.look.tokens.map((token) => `--${token.name}`));
  for (const moment of tokens.motion.moments.tokens) names.add(`--${moment.name}`);
  for (const [group, entries] of Object.entries(tokens.look.componentTokens)) {
    if (group === "note" || typeof entries !== "object") continue;
    for (const name of Object.keys(entries)) names.add(`--${name}`);
  }
  return names;
}

/** Shape tokens: borders widths, corners, offsets and sizes stay in high contrast. */
const shapeToken = /(-width|-radius|-press-x|-press-y|-size|-weight|-tracking|-case)$/;

/**
 * What is wrong with a look's data: a token that isn't a look or component token, a solid entry
 * the look doesn't set, a shape token in the solid list, or a look that changes colour or material
 * without a solid list.
 */
export function lookProblems(tokens: Tokens, look: Look): string[] {
  const allowed = lookTokenNames(tokens);
  const problems: string[] = [];
  const set = { ...look.tokens, ...(look.darkTokens ?? {}) };
  for (const name of Object.keys(set)) {
    if (!allowed.has(name)) {
      problems.push(`${look.id} sets ${name}, which is not a look or component token.`);
    }
  }
  for (const name of look.solid) {
    if (!(name in set)) problems.push(`${look.id} lists ${name} as solid but doesn't set it.`);
    if (shapeToken.test(name)) {
      problems.push(`${look.id} lists the shape token ${name} as solid; shapes never reset.`);
    }
  }
  const material = Object.entries(set).some(
    ([name, value]) => name.endsWith("-filter") || /transparent\)|var\(--accent\)/.test(value),
  );
  if (material && look.solid.length === 0) {
    problems.push(`${look.id} changes colour or material, so it needs a solid list.`);
  }
  if (look.scroll) {
    const scroll = chromeScroll(look);
    const percent = (value: string | undefined) =>
      Number(/^(\d+(?:\.\d+)?)%$/.exec(value ?? "")?.[1]);
    if (!scroll) {
      problems.push(
        `${look.id}'s scroll needs from, to, range and fallback, and the look must set --chrome-alpha.`,
      );
    } else {
      if (scroll.from !== look.tokens["--chrome-alpha"]) {
        problems.push(`${look.id}'s scroll starts at ${scroll.from}, not at its --chrome-alpha.`);
      }
      // Chrome only ever turns more solid as the page scrolls, and the fallback is the safer one.
      for (const key of ["to", "fallback"] as const) {
        if (!(percent(scroll[key]) >= percent(scroll.from))) {
          problems.push(`${look.id}'s scroll ${key} (${scroll[key]}) is clearer than its start.`);
        }
      }
    }
  }
  for (const [hint, values] of lookHints(look)) {
    if (!(backdropHints as readonly string[]).includes(hint)) {
      problems.push(`${look.id} has the hint ${hint}; hints are ${backdropHints.join(", ")}.`);
    }
    for (const name of Object.keys(values)) {
      const text = (hintTextTokens as readonly string[]).includes(name);
      if (!text && (!name.startsWith("--float-") || !allowed.has(name))) {
        problems.push(
          `${look.id}'s ${hint} hint sets ${name}; hints set --float- tokens and fixed text colours only.`,
        );
      }
    }
  }
  return problems;
}

// ---------------------------------------------------------------------------------------------
// See-through contrast. Text on a see-through layer has to stay readable whatever is behind it:
// each layer is measured as it composites over the theme's background, foreground and chart
// colours (and black and white for floating controls, which sit over photos), in light and dark,
// for every built-in theme. A layer that fails is made more opaque until every check passes; it is
// never made more transparent than the look asks.
// ---------------------------------------------------------------------------------------------

/** The text minimum on a see-through layer. */
export const seeThroughTextMinimum = 4.5;

/** A see-through layer: the token that sets it, the colour it tints and its opacity in percent. */
export interface SeeThroughLayer {
  token: string;
  /** The theme colour the layer tints with, or `rgb` for a fixed tint. */
  source: string;
  /** A fixed tint, such as the black of a dark backdrop hint. */
  rgb?: [number, number, number];
  percent: number;
  /** How to write the token back with another opacity. */
  write: (percent: number) => string;
}

const clearMix = /^color-mix\(in oklab, var\(--([\w-]+)\) (\d+(?:\.\d+)?)%, transparent\)$/;
const clearRgb = /^rgb\((\d+) (\d+) (\d+) \/ (\d*\.?\d+)\)$/;
/** An opacity in percent as a 0–1 alpha, without float noise: 34 → 0.34. */
const alphaOf = (percent: number) => Number((percent / 100).toFixed(4));
/** The layers people read text on: fills tinted from a surface colour. */
const layerSources = new Set(["background", "surface", "popover"]);

/** The see-through layers among a set of look values. */
export function seeThroughLayers(values: Record<string, string>): SeeThroughLayer[] {
  const layers: SeeThroughLayer[] = [];
  for (const [token, value] of Object.entries(values)) {
    const alpha = token === "--chrome-alpha" ? /^(\d+(?:\.\d+)?)%$/.exec(value.trim()) : null;
    if (alpha) {
      layers.push({
        token,
        source: "background",
        percent: Number(alpha[1]),
        write: (percent) => `${percent}%`,
      });
      continue;
    }
    const tint = token.endsWith("-bg") ? clearRgb.exec(value.trim()) : null;
    if (tint) {
      const rgb = [1, 2, 3].map((i) => Number(tint[i])) as [number, number, number];
      layers.push({
        token,
        source: "rgb",
        rgb,
        percent: Number((Number(tint[4]) * 100).toFixed(2)),
        write: (percent) => `rgb(${rgb.join(" ")} / ${alphaOf(percent)})`,
      });
      continue;
    }
    const mix = clearMix.exec(value.trim());
    if (!mix || !layerSources.has(mix[1] as string)) continue;
    const source = mix[1] as string;
    layers.push({
      token,
      source,
      percent: Number(mix[2]),
      write: (percent) => `color-mix(in oklab, var(--${source}) ${percent}%, transparent)`,
    });
  }
  return layers;
}

type Rgb = [number, number, number];

function rgbOf(hex: string): Rgb | null {
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!match) return null;
  return [1, 2, 3].map((i) => Number.parseInt(match[i] as string, 16)) as Rgb;
}

function luminanceOf(rgb: Rgb): number {
  const [r, g, b] = rgb.map((value) => {
    const c = value / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratioOf(a: Rgb, b: Rgb): number {
  const la = luminanceOf(a);
  const lb = luminanceOf(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** A colour at an opacity over an opaque ground, as the browser composites it. */
function over(top: Rgb, percent: number, ground: Rgb): Rgb {
  const a = percent / 100;
  return top.map((value, i) => a * value + (1 - a) * (ground[i] as number)) as Rgb;
}

type ColorMode = "light" | "dark";

/** One ground a layer is measured over. */
interface Ground {
  name: string;
  rgb: Rgb;
}

/** A theme's colours in one mode, for the themes a look is checked with. */
interface Palette {
  theme: string;
  mode: ColorMode;
  color: (name: string) => Rgb | null;
}

/** The built-in themes in each of their modes. High contrast is left out: glass is solid there. */
function palettes(): Palette[] {
  const out: Palette[] = [];
  for (const file of Object.values(builtInThemeFiles)) {
    if (file.id === "high-contrast") continue;
    const modes: ColorMode[] =
      file.modes === "light+dark" ? ["light", "dark"] : [file.modes as ColorMode];
    for (const mode of modes) {
      out.push({
        theme: file.id,
        mode,
        color: (name) => {
          const value = file.tokens[name]?.[mode]?.value;
          return value ? rgbOf(value) : null;
        },
      });
    }
  }
  return out;
}

const groundNames = [
  "background",
  "foreground",
  "chart-1",
  "chart-2",
  "chart-3",
  "chart-4",
  "chart-5",
];

const black: Ground = { name: "black", rgb: [0, 0, 0] };
const white: Ground = { name: "white", rgb: [255, 255, 255] };

/** The backdrop hints a look may set: `dark`, `light`, `busy`. */
export const backdropHints = ["dark", "light", "busy"] as const;
export type BackdropHint = (typeof backdropHints)[number];

/** The text tokens a hint may fix, so its controls read on the tint whatever the page's mode. */
export const hintTextTokens = [
  "--foreground",
  "--muted-foreground",
  "--hover",
  "--muted",
  "--muted-hover",
  "--border",
  "--ring",
  "--focus-ring",
] as const;

/** The text colours read on a layer: the ones a hint fixes, or the theme's `foreground`. */
const readTokens = ["--foreground", "--muted-foreground"];

const rgbColour = /^rgb\((\d+) (\d+) (\d+)(?: \/ (\d*\.?\d+))?\)$/;

/** A fixed `rgb()` colour and its alpha, 0 to 1. */
function rgbaOf(value: string): { rgb: Rgb; alpha: number } | null {
  const match = rgbColour.exec(value.trim());
  if (!match) return null;
  return {
    rgb: [1, 2, 3].map((i) => Number(match[i])) as Rgb,
    alpha: match[4] === undefined ? 1 : Number(match[4]),
  };
}

/** One text colour to check: a name for messages, and the colour with its alpha. */
interface Text {
  name: string;
  rgb: Rgb;
  alpha: number;
}

/** The fixed text colours a hint sets, if any. */
function hintTexts(values: Record<string, string>): Text[] {
  return readTokens.flatMap((name) => {
    const colour = values[name] ? rgbaOf(values[name] as string) : null;
    return colour ? [{ name, ...colour }] : [];
  });
}

function groundsFor(layer: SeeThroughLayer, palette: Palette, hint?: string): Ground[] {
  // A dark hint says the image behind is dark, a light one that it is light: black and white
  // stand in for them.
  if (hint === "dark") return [black];
  if (hint === "light") return [white];
  const grounds = groundNames.flatMap((name) => {
    const rgb = palette.color(name);
    return rgb ? [{ name, rgb }] : [];
  });
  // Floating controls sit over photos and video: black and white stand in for them.
  if (layer.token.startsWith("--float-")) grounds.push(black, white);
  return grounds;
}

/** One failed see-through check. */
export interface SeeThroughProblem {
  token: string;
  /** The backdrop hint the layer was checked under, if any. */
  hint?: string;
  theme: string;
  mode: ColorMode;
  ground: string;
  ratio: number;
  message: string;
}

/**
 * Text on each layer, over each ground, at the given opacity: the theme's `foreground`, or the
 * text colours a hint fixes (each composited over the layer when it is see-through itself).
 */
function layerProblems(
  layer: SeeThroughLayer,
  palette: Palette,
  percent: number,
  hint?: string,
  fixed: Text[] = [],
) {
  const problems: SeeThroughProblem[] = [];
  const source = layer.rgb ?? palette.color(layer.source);
  const foreground = palette.color("foreground");
  const texts: Text[] =
    fixed.length > 0
      ? fixed
      : foreground
        ? [{ name: "foreground", rgb: foreground, alpha: 1 }]
        : [];
  if (!source) return problems;
  const where = hint ? `${layer.token} (data-backdrop="${hint}")` : layer.token;
  for (const ground of groundsFor(layer, palette, hint)) {
    const surface = over(source, percent, ground.rgb);
    for (const text of texts) {
      const ratio = ratioOf(over(text.rgb, text.alpha * 100, surface), surface);
      if (ratio >= seeThroughTextMinimum) continue;
      const what = fixed.length > 0 ? `${text.name} text` : "Text";
      problems.push({
        token: layer.token,
        ...(hint ? { hint } : {}),
        theme: palette.theme,
        mode: palette.mode,
        ground: ground.name,
        ratio,
        message: `${what} on ${where} at ${percent}% over ${ground.name} is ${Math.floor(ratio * 10) / 10}:1 in ${palette.theme} ${palette.mode}, below ${seeThroughTextMinimum}:1.`,
      });
    }
  }
  return problems;
}

/** The values a look applies in one mode: its tokens, with its dark values over them in dark. */
function valuesIn(look: Look, mode: ColorMode): Record<string, string> {
  return mode === "dark" ? { ...look.tokens, ...(look.darkTokens ?? {}) } : look.tokens;
}

/** A look's backdrop hints with their values, leaving out its notes. */
export function lookHints(look: Look): [string, Record<string, string>][] {
  return Object.entries(look.hints ?? {}).flatMap(([name, values]) =>
    typeof values === "object" ? [[name, values] as [string, Record<string, string>]] : [],
  );
}

/**
 * Every see-through check a look fails as written: text on each layer below 4.5:1 over a ground,
 * in any built-in theme and mode, and on each backdrop hint's layers over what the hint says is
 * behind them (black for `dark`, white for `light`, the usual grounds for any other). A look
 * without see-through layers passes.
 */
export function checkSeeThrough(look: Look): SeeThroughProblem[] {
  const problems: SeeThroughProblem[] = [];
  for (const palette of palettes()) {
    for (const layer of seeThroughLayers(valuesIn(look, palette.mode))) {
      problems.push(...layerProblems(layer, palette, layer.percent));
    }
  }
  for (const [hint, values] of lookHints(look)) {
    for (const palette of palettes()) {
      for (const layer of seeThroughLayers(values)) {
        problems.push(...layerProblems(layer, palette, layer.percent, hint, hintTexts(values)));
      }
    }
  }
  return problems;
}

/** The lowest opacity, at or above the layer's own, at which every check passes in one mode. */
function passingPercent(
  layer: SeeThroughLayer,
  mode: ColorMode,
  hint?: string,
  fixed: Text[] = [],
): number {
  const inMode = palettes().filter((palette) => palette.mode === mode);
  for (let percent = Math.ceil(layer.percent); percent < 100; percent++) {
    if (
      inMode.every((palette) => layerProblems(layer, palette, percent, hint, fixed).length === 0)
    ) {
      return Math.max(percent, layer.percent);
    }
  }
  return 100;
}

/**
 * The look with each see-through layer made just opaque enough for every check to pass: a layer
 * that fails in light mode is raised for both modes, and one that fails only in dark mode gets a
 * dark value. Backdrop hints are raised the same way, with the text colours they fix, to one value
 * that passes in both modes. A look that passes comes back unchanged.
 */
export function withSeeThroughContrast(look: Look): Look {
  const tokens = { ...look.tokens };
  const darkTokens = { ...(look.darkTokens ?? {}) };
  for (const layer of seeThroughLayers(look.tokens)) {
    const light = passingPercent(layer, "light");
    if (light !== layer.percent) tokens[layer.token] = layer.write(light);
  }
  for (const layer of seeThroughLayers(valuesIn({ ...look, tokens }, "dark"))) {
    const dark = passingPercent(layer, "dark");
    if (dark !== layer.percent) darkTokens[layer.token] = layer.write(dark);
  }
  // A hint has one value for both modes: the one that passes in each mode it is read in.
  const hints: Record<string, string | Record<string, string>> = { ...(look.hints ?? {}) };
  for (const [hint, own] of lookHints(look)) {
    const values = { ...own };
    for (const layer of seeThroughLayers(own)) {
      const modes: ColorMode[] = ["light", "dark"];
      const percent = Math.max(
        ...modes.map((mode) => passingPercent(layer, mode, hint, hintTexts(own))),
      );
      if (percent !== layer.percent) values[layer.token] = layer.write(percent);
    }
    hints[hint] = values;
  }
  return {
    ...look,
    tokens,
    ...(Object.keys(darkTokens).length > 0 ? { darkTokens } : {}),
    ...(look.hints ? { hints } : {}),
  };
}

// ---------------------------------------------------------------------------------------------
// The look block.
// ---------------------------------------------------------------------------------------------

export interface LookBlockOptions {
  /** A `[data-look="<id>"]` block that applies only inside such an element. */
  scoped?: boolean;
  /**
   * The project's theme is high contrast: the solid reset applies everywhere, not only under a
   * high-contrast or reduced-transparency setting.
   */
  solid?: boolean;
}

const lowContrastOrClear = ':is([data-theme="high-contrast"], [data-transparency="reduce"])';
const lessTransparency = "(prefers-reduced-transparency: reduce), (prefers-contrast: more)";
const noBackdropFilter =
  "not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))";

function rule(selectors: string[], declarations: string[], indent = ""): string[] {
  return [
    ...selectors.map(
      (selector, i) => `${indent}${selector}${i < selectors.length - 1 ? "," : " {"}`,
    ),
    ...declarations.map((line) => `${indent}  ${line}`),
    `${indent}}`,
  ];
}

const declare = (values: Record<string, string>) =>
  Object.entries(values).map(([name, value]) => `${name}: ${value};`);

/** The keyframes that turn chrome more solid as the page scrolls. */
export const chromeKeyframes = "kolam-chrome-solid";

/** How a look's chrome follows the scroll: its start, end, scroll range and fixed fallback. */
export interface ChromeScroll {
  from: string;
  to: string;
  range: string;
  fallback: string;
}

/** A look's scroll data, when it has all of it and sets `--chrome-alpha`. */
export function chromeScroll(look: Look): ChromeScroll | undefined {
  const scroll = look.scroll;
  if (!scroll || !("--chrome-alpha" in look.tokens)) return undefined;
  const { from, to, range, fallback } = scroll;
  if (!from || !to || !range || !fallback) return undefined;
  return { from, to, range, fallback };
}

/**
 * `--chrome-alpha` registered as a percentage that inherits, starting at 100%: chrome is solid
 * unless a look makes it see-through, and the scroll animation can move it smoothly.
 */
function chromeProperty(look: Look): string[] {
  if (!chromeScroll(look)) return [];
  return [
    "@property --chrome-alpha {",
    '  syntax: "<percentage>";',
    "  inherits: true;",
    "  initial-value: 100%;",
    "}",
  ];
}

/**
 * Chrome (`data-chrome`: app headers, sidebars, toolbars over scrolling content) is the page
 * background at `--chrome-alpha`, blurred, with the look's hairline. A scroll-driven animation
 * takes `--chrome-alpha` from the look's value to `to` over the scroll range, following the page
 * (`scroll(root)`), or the nearest scroll area with `data-chrome="nearest"`. No script runs. A
 * browser without scroll-driven animations keeps the fixed fallback.
 */
function chromeRules(look: Look, inLook: (selector: string) => string[]): string[] {
  const scroll = chromeScroll(look);
  if (!scroll) return [];
  return [
    "/* Chrome turns more solid as content scrolls under it, with no script. */",
    ...rule(inLook("[data-chrome]"), [
      "background-color: color-mix(in oklab, var(--background) var(--chrome-alpha, 100%), transparent);",
      "-webkit-backdrop-filter: var(--chrome-filter, none);",
      "backdrop-filter: var(--chrome-filter, none);",
      "border-color: var(--chrome-border-color, var(--border));",
    ]),
    `@keyframes ${chromeKeyframes} {`,
    ...rule(["to"], [`--chrome-alpha: ${scroll.to};`], "  "),
    "}",
    "@supports (animation-timeline: scroll()) {",
    ...rule(
      inLook("[data-chrome]"),
      [
        `animation: ${chromeKeyframes} linear both;`,
        "animation-timeline: scroll(root);",
        `animation-range: ${scroll.range};`,
      ],
      "  ",
    ),
    ...rule(inLook('[data-chrome="nearest"]'), ["animation-timeline: scroll(nearest);"], "  "),
    "}",
    "@supports not (animation-timeline: scroll()) {",
    ...rule(inLook("[data-chrome]"), [`--chrome-alpha: ${scroll.fallback};`], "  "),
    "}",
  ];
}

/**
 * Backdrop hints: an app marks a region with `data-backdrop="dark" | "light" | "busy"`, and the
 * floating controls (`data-float`) inside it take the hint's values: a tint, and for `dark` and
 * `light` fixed text, hover, border and focus colours that read on that tint in either mode. Only
 * the look's block writes these, so every other look ignores the hints.
 */
function hintRules(look: Look, inLook: (selector: string) => string[]): string[] {
  const hints = lookHints(look);
  if (hints.length === 0) return [];
  const lines = [
    "/* Floating controls take a tint that suits what the app says is behind them. */",
  ];
  for (const [hint, values] of hints) {
    lines.push(...rule(inLook(`[data-backdrop="${hint}"] [data-float]`), declare(values)));
  }
  return lines;
}

/**
 * The resets chrome and hinted controls need on themselves, since they set their own values:
 * chrome stops following the scroll and goes back to solid, a hint's surface tokens empty and its
 * text colours take the page's again.
 */
function ownResets(look: Look, solid: string[]): [string, string[]][] {
  const out: [string, string[]][] = [];
  if (chromeScroll(look) && solid.includes("--chrome-alpha")) {
    out.push(["[data-chrome]", ["animation: none;", "--chrome-alpha: initial;"]]);
  }
  const hinted = new Set(lookHints(look).flatMap(([, values]) => Object.keys(values)));
  const reset = solid.filter((name) => hinted.has(name)).map((name) => `${name}: initial;`);
  // Fixed text colours go back to the page's own, so the solid popover reads as it always does.
  const texts = hintTextTokens
    .filter((name) => hinted.has(name))
    .map((name) => `${name}: inherit;`);
  if (reset.length + texts.length > 0) {
    out.push(["[data-backdrop] [data-float]", [...reset, ...texts]]);
  }
  return out;
}

/**
 * The CSS block that applies a look: its tokens on the look's root and again on every
 * `[data-mode]` element (a value such as `var(--popover)` resolves where it is declared, so a dark
 * section inside a light page gets dark tints), its dark values, and the solid reset: in high
 * contrast, with `prefers-contrast: more`, with reduced transparency (the OS setting or
 * `data-transparency="reduce"`) and, for a look that blurs, in browsers without
 * `backdrop-filter`, each token in the look's `solid` list is reset to `initial`, which empties
 * it, so components fall back to the theme's solid colours and strong borders. Shape tokens are
 * never reset. The page ground (`body`, or the scoped element) shows the look's backdrop.
 *
 * Without `scoped` it applies to the whole page (`:root`); with it, inside `[data-look="<id>"]`.
 * A look that sets no tokens (Flat) has no block: the empty string.
 */
export function generateLookBlock(look: Look, options: LookBlockOptions = {}): string {
  if (Object.keys(look.tokens).length === 0) return "";
  const resolved = withSeeThroughContrast(look);
  const scope = options.scoped ? `[data-look="${look.id}"]` : ":root";
  const lines: string[] = [
    options.scoped ? scopedLookBlockStart(look.id) : lookBlockStart(look.id),
    `/* ${look.name}: ${look.summary} A look never changes the theme's colours or the radius scale. */`,
    ...chromeProperty(resolved),
  ];

  const base = options.scoped ? [scope, `${scope} [data-mode]`] : [":root", "[data-mode]"];
  lines.push(...rule(base, declare(resolved.tokens)));

  const dark = resolved.darkTokens ?? {};
  if (Object.keys(dark).length > 0) {
    const darkSelectors = options.scoped
      ? [
          `${scope}[data-mode="dark"]`,
          `${scope} [data-mode="dark"]`,
          `:where([data-mode="dark"]) ${scope}:not([data-mode="light"])`,
        ]
      : ['[data-mode="dark"]'];
    lines.push(...rule(darkSelectors, declare(dark)));
    lines.push("@media (prefers-color-scheme: dark) {");
    lines.push(
      ...rule(
        [
          options.scoped
            ? `:where(:root:not([data-mode="light"])) ${scope}:not([data-mode])`
            : ':root:not([data-mode="light"])',
        ],
        declare(dark),
        "  ",
      ),
    );
    lines.push("}");
  }

  // A selector inside the look: under or on the scoped element, or anywhere on the page.
  const inLook = (selector: string) =>
    options.scoped ? [`${scope} ${selector}`, `${scope}${selector}`] : [selector];
  lines.push(...chromeRules(resolved, inLook));
  lines.push(...hintRules(resolved, inLook));

  const solid = resolved.solid.filter((name) => name in resolved.tokens || name in dark);
  if (solid.length > 0) {
    const reset = solid.map((name) => `${name}: initial;`);
    // Selectors at least as specific as the dark ones above, so the reset always wins.
    const always = options.scoped
      ? [`:root ${scope}`, `${scope}:root`, `:root ${scope} [data-mode]`]
      : [":root", ':root:not([data-mode="light"])', "[data-mode]"];
    if (options.solid) {
      lines.push("/* The project's theme is high contrast: every surface is solid. */");
      lines.push(...rule(always, reset));
      for (const [selector, declarations] of ownResets(resolved, solid)) {
        lines.push(...rule(inLook(selector), declarations));
      }
    }
    lines.push(
      "/* High contrast and reduced transparency: initial empties a token, so the theme's solid value applies. */",
    );
    const set = lowContrastOrClear;
    const settings = options.scoped
      ? [
          `${set} ${scope}`,
          `${scope}${set}`,
          `${scope} ${set}`,
          `${set} ${scope} [data-mode]`,
          `${scope}${set} [data-mode]`,
          `${scope} ${set} [data-mode]`,
        ]
      : [`:root${set}`, set, `${set} [data-mode]`, `[data-mode]${set}`];
    lines.push(...rule(settings, reset));
    // Chrome and hinted controls set their own values, so they are reset where they are too.
    const settingsOn = (selector: string) =>
      options.scoped
        ? [
            `${set} ${scope} ${selector}`,
            `${set} ${scope}${selector}`,
            `${scope}${set} ${selector}`,
            `${scope} ${set} ${selector}`,
          ]
        : [`${set} ${selector}`];
    const own = ownResets(resolved, solid);
    for (const [selector, declarations] of own) {
      lines.push(...rule(settingsOn(selector), declarations));
    }
    lines.push(
      `@media ${lessTransparency} {`,
      ...rule(always, reset, "  "),
      ...own.flatMap(([selector, declarations]) => rule(inLook(selector), declarations, "  ")),
      "}",
    );
    const blurs = Object.keys(resolved.tokens).some((name) => name.endsWith("-filter"));
    if (blurs) {
      // The page ground stays: only the surfaces that would show it unblurred turn solid.
      const surfaces = reset.filter((line) => !line.startsWith("--look-backdrop:"));
      lines.push(
        "/* Without backdrop-filter, see-through surfaces use the solid theme surfaces. */",
      );
      lines.push(
        `@supports ${noBackdropFilter} {`,
        ...rule(always, surfaces, "  "),
        ...own.flatMap(([selector, declarations]) => rule(inLook(selector), declarations, "  ")),
        "}",
      );
    }
  }

  if ("--look-backdrop" in resolved.tokens) {
    // The page ground stays put while the page scrolls, so glass always has colour behind it.
    lines.push(
      ...(options.scoped
        ? rule([scope], ["background: var(--look-backdrop, var(--background));"])
        : rule(
            ["body"],
            [
              "background: var(--look-backdrop, var(--background));",
              "background-attachment: fixed;",
            ],
          )),
    );
  }
  lines.push(options.scoped ? scopedLookBlockEnd : lookBlockEnd, "");
  return lines.join("\n");
}

/**
 * Every built-in look as a `[data-look="<id>"]` block, for previews that show looks side by side
 * in one page (`@kolamui/tokens/looks.css`). A page with no `data-look` element is unchanged.
 */
export function generateLooksCss(tokens: Tokens): string {
  return tokens.looks.items
    .map((look) => generateLookBlock(look, { scoped: true }))
    .filter(Boolean)
    .join("\n");
}
