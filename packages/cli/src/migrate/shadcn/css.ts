import { contrastRatio, hexToOklch, oklchToHex, rgbToHex } from "@kolamui/color";
import { generateThemeBlock, type Tokens, themeBlockEnd, themeBlockStart } from "@kolamui/tokens";

/** A `{ … }` block in a stylesheet: the text before the brace and where its body is. */
export interface Block {
  prelude: string;
  start: number;
  end: number;
  bodyStart: number;
  bodyEnd: number;
}

/** The blocks of a stylesheet at the top level and one level inside `@layer`. */
export function scanBlocks(css: string, from = 0, to = css.length, nested = true): Block[] {
  const blocks: Block[] = [];
  let depth = 0;
  let preludeStart = from;
  let open = -1;
  let i = from;
  while (i < to) {
    const char = css[i];
    if (char === "/" && css[i + 1] === "*") {
      const close = css.indexOf("*/", i + 2);
      i = close === -1 ? to : close + 2;
      continue;
    }
    if (char === '"' || char === "'") {
      let j = i + 1;
      while (j < to && css[j] !== char) j += css[j] === "\\" ? 2 : 1;
      i = j + 1;
      continue;
    }
    if (char === "{") {
      if (depth === 0) open = i;
      depth++;
    } else if (char === "}") {
      depth--;
      if (depth === 0 && open !== -1) {
        const prelude = stripComments(css.slice(preludeStart, open)).trim();
        const start = preludeStart + leadingSpace(css.slice(preludeStart, open));
        const block = { prelude, start, end: i + 1, bodyStart: open + 1, bodyEnd: i };
        if (nested && /^@layer\b/.test(prelude)) {
          blocks.push(...scanBlocks(css, block.bodyStart, block.bodyEnd, false));
        } else {
          blocks.push(block);
        }
        preludeStart = i + 1;
        open = -1;
      }
    } else if (char === ";" && depth === 0) {
      preludeStart = i + 1;
    }
    i++;
  }
  return blocks;
}

const stripComments = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, "");

/** Offset of the first non-space, non-comment character. */
function leadingSpace(text: string): number {
  const match = /^(?:\s|\/\*[\s\S]*?\*\/)*/.exec(text);
  return match ? match[0].length : 0;
}

export interface Declaration {
  name: string;
  value: string;
}

/** The custom properties declared in a block body, in order. */
export function declarations(body: string): Declaration[] {
  const out: Declaration[] = [];
  for (const part of stripComments(body).split(";")) {
    const match = /^\s*(--[\w-]+)\s*:\s*([\s\S]*?)\s*$/.exec(part);
    if (match) out.push({ name: match[1] as string, value: match[2] as string });
  }
  return out;
}

export interface Color {
  /** The colour as `oklch(L C H)` or `oklch(L C H / A)`. */
  css: string;
  /** Opaque `#RRGGBB` for contrast checks; null when the colour is translucent. */
  hex: string | null;
}

const num = (text: string) => Number.parseFloat(text);
const round = (n: number, digits = 3) => {
  const factor = 10 ** digits;
  const value = Math.round(n * factor) / factor;
  return Object.is(value, -0) ? 0 : value;
};

function alphaOf(text: string | undefined): number | null {
  if (text === undefined) return null;
  const trimmed = text.trim();
  return trimmed.endsWith("%") ? num(trimmed) / 100 : num(trimmed);
}

function formatOklch(l: number, c: number, h: number, alpha: number | null): Color {
  const chroma = c < 0.0005 ? 0 : c;
  const hue = chroma === 0 ? 0 : h;
  const body = `${round(l)} ${round(chroma)} ${round(hue)}`;
  const opaque = alpha === null || alpha >= 1;
  return {
    css: opaque ? `oklch(${body})` : `oklch(${body} / ${round(alpha * 100, 1)}%)`,
    hex: opaque ? oklchToHex({ l, c: chroma, h: hue }) : null,
  };
}

function fromRgb(r: number, g: number, b: number, alpha: number | null): Color {
  const hex = rgbToHex([r, g, b]);
  const { l, c, h } = hexToOklch(hex);
  return formatOklch(l, c, h, alpha);
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)];
}

/**
 * A colour value as shadcn/ui themes write it (`oklch()`, `hsl()`, a bare HSL triplet such as
 * `240 5.9% 10%`, hex or `rgb()`) in OKLCH, or null when the value isn't a colour.
 */
export function toOklch(value: string): Color | null {
  const v = value.trim().toLowerCase();
  const oklch =
    /^oklch\(\s*([\d.]+%?)\s+([\d.]+%?)\s+([\d.]+)(?:deg)?\s*(?:\/\s*([\d.]+%?))?\s*\)$/.exec(v);
  if (oklch) {
    const [, l, c, h, a] = oklch as unknown as [string, string, string, string, string?];
    const lightness = l.endsWith("%") ? num(l) / 100 : num(l);
    const chroma = c.endsWith("%") ? (num(c) / 100) * 0.4 : num(c);
    return formatOklch(lightness, chroma, num(h), alphaOf(a));
  }
  const hsl =
    /^(?:hsla?\(\s*)?([\d.]+)(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%\s*(?:[/,]\s*([\d.]+%?))?\s*\)?$/.exec(
      v,
    );
  if (hsl && (v.startsWith("hsl") || !v.includes("("))) {
    const [, h, s, l, a] = hsl as unknown as [string, string, string, string, string?];
    const [r, g, b] = hslToRgb(num(h), num(s) / 100, num(l) / 100);
    return fromRgb(r, g, b, alphaOf(a));
  }
  const hex = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(v);
  if (hex) {
    let digits = hex[1] as string;
    if (digits.length <= 4) digits = [...digits].map((d) => d + d).join("");
    const channel = (i: number) => Number.parseInt(digits.slice(i, i + 2), 16) / 255;
    return fromRgb(channel(0), channel(2), channel(4), digits.length === 8 ? channel(6) : null);
  }
  const rgb = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)\s*(?:[/,]\s*([\d.]+%?))?\s*\)$/.exec(
    v,
  );
  if (rgb) {
    const [, r, g, b, a] = rgb as unknown as [string, string, string, string, string?];
    return fromRgb(num(r) / 255, num(g) / 255, num(b) / 255, alphaOf(a));
  }
  return null;
}

/** A length in px, from `px` or `rem` (16px), or null. */
function toPx(value: string): number | null {
  const match = /^([\d.]+)(px|rem)?$/.exec(value.trim());
  if (!match) return null;
  return match[2] === "rem" ? num(match[1] as string) * 16 : num(match[1] as string);
}

type Selector =
  | { kind: "light" }
  | { kind: "dark" }
  | { kind: "theme"; name: string; dark: boolean };

/** Which part of a shadcn/ui theme a selector holds. */
function selectorKind(prelude: string): Selector | null {
  const s = prelude.replace(/\s+/g, " ").trim();
  if (s === ":root" || s === ":root, :host" || s === "html") return { kind: "light" };
  if (s === ".dark" || s === ":root.dark" || s === "html.dark" || s === ".dark:root")
    return { kind: "dark" };
  const theme = /^(?:\.dark \.theme-([\w-]+)|\.theme-([\w-]+)\.dark|\.theme-([\w-]+))$/.exec(s);
  if (theme) {
    const name = (theme[1] ?? theme[2] ?? theme[3]) as string;
    return { kind: "theme", name, dark: theme[3] === undefined };
  }
  return null;
}

export interface ShadcnTheme {
  light: Map<string, string>;
  dark: Map<string, string>;
  /** Extra themes from `.theme-<name>` classes. */
  themes: Map<string, { light: Map<string, string>; dark: Map<string, string> }>;
  /** Blocks that hold the theme, to comment out. */
  blocks: Block[];
  /** `@theme` blocks and their declarations. */
  themeBlocks: { block: Block; declarations: Declaration[] }[];
  /** A `@custom-variant dark` statement for the `.dark` class. */
  darkVariant: { start: number; end: number } | null;
}

/** Reads the CSS variables of a shadcn/ui theme: `:root`, `.dark`, `.theme-*` and `@theme`. */
export function readShadcnTheme(css: string): ShadcnTheme {
  const theme: ShadcnTheme = {
    light: new Map(),
    dark: new Map(),
    themes: new Map(),
    blocks: [],
    themeBlocks: [],
    darkVariant: null,
  };
  for (const block of scanBlocks(css)) {
    const body = css.slice(block.bodyStart, block.bodyEnd);
    if (/^@theme\b/.test(block.prelude)) {
      theme.themeBlocks.push({ block, declarations: declarations(body) });
      continue;
    }
    const kind = selectorKind(block.prelude);
    if (!kind) continue;
    const decls = declarations(body);
    if (decls.length === 0) continue;
    let target: Map<string, string>;
    if (kind.kind === "theme") {
      const entry = theme.themes.get(kind.name) ?? { light: new Map(), dark: new Map() };
      theme.themes.set(kind.name, entry);
      target = kind.dark ? entry.dark : entry.light;
    } else {
      target = kind.kind === "dark" ? theme.dark : theme.light;
    }
    for (const d of decls) target.set(d.name, d.value);
    theme.blocks.push(block);
  }
  const blank = css.replace(/\/\*[\s\S]*?\*\//g, (m) => " ".repeat(m.length));
  const variant = /@custom-variant\s+dark\s*\([^;]*\.dark[^;]*\)\s*;/.exec(blank);
  if (variant) theme.darkVariant = { start: variant.index, end: variant.index + variant[0].length };
  return theme;
}

export interface VariablePlan {
  /** shadcn variables with a Kolam token, in table order, with the token. */
  mapped: { from: string; to: string }[];
  /** Variables with no Kolam token: they stay as they are. */
  kept: string[];
}

/** Which of the theme's variables map to Kolam tokens and which are kept. */
export function planVariables(theme: ShadcnTheme, map: Record<string, string>): VariablePlan {
  const names = new Set([...theme.light.keys(), ...theme.dark.keys()]);
  for (const t of theme.themes.values())
    for (const n of [...t.light.keys(), ...t.dark.keys()]) names.add(n);
  const mapped = Object.entries(map)
    .filter(([from]) => names.has(from))
    .map(([from, to]) => ({ from, to }));
  const kept = [...names].filter((n) => !(n in map));
  return { mapped, kept };
}

interface TokenValue {
  light?: Color;
  dark?: Color;
}

/** The Kolam token values a set of shadcn variables gives: the same-named variable wins. */
function tokenValues(
  light: Map<string, string>,
  dark: Map<string, string>,
  map: Record<string, string>,
): Map<string, TokenValue> {
  const out = new Map<string, TokenValue>();
  const order = Object.entries(map).sort(([a, ta], [b, tb]) => Number(a !== ta) - Number(b !== tb));
  for (const [from, to] of order) {
    if (to.startsWith("--radius")) continue;
    const name = to.slice(2);
    const entry = out.get(name) ?? {};
    const l = light.get(from);
    const d = dark.get(from);
    const lc = l === undefined ? null : toOklch(l);
    const dc = d === undefined ? null : toOklch(d);
    if (lc && !entry.light) entry.light = lc;
    if (dc && !entry.dark) entry.dark = dc;
    if (entry.light || entry.dark) out.set(name, entry);
  }
  return out;
}

/** Radius scale from a base md value, as the radius setting derives it. */
function radiusScale(md: number): Record<string, string> {
  const px = (n: number) => `${round(n, 2)}px`;
  return {
    "radius-xs": px(Math.floor(md / 2)),
    "radius-sm": px(Math.max(0, md - 2)),
    "radius-md": px(md),
    "radius-lg": px(md + 2),
    "radius-xl": px(md + 4),
    "radius-2xl": px(md * 2),
    "radius-3xl": px(md * 2.5),
  };
}

const hexRgb = (hex: string) =>
  [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)).join(",");

/**
 * Points literal Kolam colours inside a value (focus rings, soft fills) at the token they came
 * from, so a mapped token carries through: `#E0502A` becomes `var(--ring)` and
 * `rgba(224,80,42,0.22)` a 22% mix of it.
 */
function relink(value: string, links: { name: string; hex: string }[]): string {
  let out = value;
  for (const { name, hex } of links) {
    if (!/^#[0-9a-f]{6}$/i.test(hex)) continue;
    out = out.replace(new RegExp(hex, "gi"), `var(--${name})`);
    const rgba = new RegExp(
      `rgba\\(\\s*${hexRgb(hex).replace(/,/g, "\\s*,\\s*")}\\s*,\\s*([\\d.]+)\\s*\\)`,
      "gi",
    );
    out = out.replace(
      rgba,
      (_m, a: string) =>
        `color-mix(in oklch, var(--${name}) ${round(num(a) * 100, 1)}%, transparent)`,
    );
  }
  return out;
}

/** Kolam's tokens with the shadcn values in place, for the theme block. */
function migratedTokens(
  base: Tokens,
  values: Map<string, TokenValue>,
  radius: number | null,
): Tokens {
  const view = structuredClone(base);
  const links: Record<"light" | "dark", { name: string; hex: string }[]> = { light: [], dark: [] };
  for (const token of view.color.tokens) {
    const value = values.get(token.name);
    if (!value) continue;
    for (const mode of ["light", "dark"] as const) {
      if (value[mode]) links[mode].push({ name: token.name, hex: token.value[mode] });
    }
    token.value = {
      light: value.light?.css ?? token.value.light,
      dark: value.dark?.css ?? token.value.dark,
    };
    delete token.ref;
  }
  const relinkable = (name: string) => /-(soft)$/.test(name);
  for (const token of view.color.tokens) {
    if (values.has(token.name) || !relinkable(token.name)) continue;
    token.value = {
      light: relink(token.value.light, links.light),
      dark: relink(token.value.dark, links.dark),
    };
    delete token.value.contrast;
    delete token.ref;
  }
  for (const token of view.shadow.tokens) {
    if (typeof token.value !== "object") continue;
    token.value = {
      light: relink(token.value.light, links.light),
      dark: relink(token.value.dark, links.dark),
    };
  }
  if (radius !== null) {
    const scale = radiusScale(radius);
    for (const token of view.radius.tokens) token.value = scale[token.name] ?? token.value;
    const settings = view.radius.settings as Record<string, unknown>;
    settings.md = { ...(settings.md as Record<string, string>), ...scale };
  }
  return view;
}

export interface ContrastWarning {
  token: string;
  ground: string;
  mode: "light" | "dark";
  ratio: number;
}

/** Text pairs below 4.5:1 that involve a mapped colour, using Kolam's own pairings. */
function contrastWarnings(base: Tokens, values: Map<string, TokenValue>): ContrastWarning[] {
  const byName = new Map(base.color.tokens.map((t) => [t.name, t]));
  const hexIn = (name: string, mode: "light" | "dark"): string | null => {
    const mapped = values.get(name)?.[mode];
    if (mapped) return mapped.hex;
    const value = byName.get(name)?.value[mode];
    return value && /^#[0-9a-f]{6}$/i.test(value) ? value : null;
  };
  const warnings: ContrastWarning[] = [];
  for (const token of base.color.tokens) {
    if (!token.check) continue;
    for (const ground of token.check.grounds) {
      if (!values.has(token.name) && !values.has(ground)) continue;
      for (const mode of ["light", "dark"] as const) {
        const min = token.check.min[mode];
        if (min === undefined || min < 4.5) continue;
        const a = hexIn(token.name, mode);
        const b = hexIn(ground, mode);
        if (!a || !b) continue;
        const ratio = contrastRatio(a, b);
        if (ratio !== null && ratio < 4.5) {
          warnings.push({ token: token.name, ground, mode, ratio: Math.floor(ratio * 10) / 10 });
        }
      }
    }
  }
  return warnings;
}

export interface ThemeConversion {
  css: string;
  plan: VariablePlan;
  warnings: ContrastWarning[];
  /** Extra themes written as `[data-theme="<name>"]` blocks. */
  themes: string[];
}

const commentOut = (text: string) =>
  `/* kolam:migrate remove (shadcn/ui theme, replaced by the kolam:theme block)\n${text.replace(/\*\//g, "*\\/")}\n*/`;

function declarationBlock(selector: string, lines: string[]): string[] {
  return lines.length === 0 ? [] : [`${selector} {`, ...lines.map((l) => `  ${l}`), "}"];
}

/**
 * Converts a shadcn/ui stylesheet: writes a `local:<name>` Kolam theme block with the mapped
 * values in OKLCH right after the imports, keeps variables Kolam has no token for (dark values
 * under `[data-mode="dark"]`), points the shadcn class names kept files use at Kolam tokens, and
 * leaves the old theme in place inside comments marked for removal.
 */
export function convertTheme(
  css: string,
  options: { tokens: Tokens; map: Record<string, string>; name: string },
): ThemeConversion {
  const { map, tokens: base } = options;
  const theme = readShadcnTheme(css);
  const plan = planVariables(theme, map);
  const values = tokenValues(theme.light, theme.dark, map);
  const radiusFrom = Object.entries(map).find(([, to]) => to === "--radius-md")?.[0];
  const radius = radiusFrom ? toPx(theme.light.get(radiusFrom) ?? "") : null;
  const view = migratedTokens(base, values, radius);
  const eol = css.includes("\r\n") ? "\r\n" : "\n";

  const generated = generateThemeBlock(view, {})
    .split("\n")
    .filter((line) => !/^@import\s/.test(line));
  generated[0] = themeBlockStart(`local:${options.name}`);
  const kolamThemeNames = new Set(
    generated.flatMap((line) => {
      const m = /^\s+(--[\w-]+):\s*var\(/.exec(line);
      return m ? [m[1] as string] : [];
    }),
  );

  // Variables Kolam has no token for stay as they were.
  const keptLight = plan.kept.flatMap((n) => {
    const v = theme.light.get(n);
    return v === undefined ? [] : [`${n}: ${v};`];
  });
  const keptDark = plan.kept.flatMap((n) => {
    const v = theme.dark.get(n);
    return v === undefined ? [] : [`${n}: ${v};`];
  });
  const linkVar = (value: string) =>
    value.replace(/var\((--[\w-]+)\)/g, (m, name: string) => (map[name] ? `var(${map[name]})` : m));
  const themeLines: string[] = [];
  const seen = new Set<string>();
  for (const { declarations: decls } of theme.themeBlocks) {
    for (const { name, value } of decls) {
      if (seen.has(name)) continue;
      const kolamOwns = kolamThemeNames.has(name) && !name.startsWith("--font-");
      if (kolamOwns) continue;
      seen.add(name);
      themeLines.push(`${name}: ${linkVar(value)};`);
    }
  }

  const themeNames: string[] = [];
  const themeBlocks: string[] = [];
  for (const [name, extra] of theme.themes) {
    themeNames.push(name);
    const extraValues = tokenValues(extra.light, extra.dark, map);
    const line = (mode: "light" | "dark") =>
      [...extraValues].flatMap(([token, v]) => (v[mode] ? [`--${token}: ${v[mode]?.css};`] : []));
    const scope = `[data-theme="${name}"]`;
    themeBlocks.push(
      ...declarationBlock(scope, line("light")),
      ...declarationBlock(`[data-mode="dark"] ${scope},\n${scope}[data-mode="dark"]`, line("dark")),
    );
  }

  const compat = [
    "/* kolam:migrate shadcn: variables Kolam has no token for, kept as they were, and the shadcn/ui class names your kept files use, pointed at Kolam tokens. */",
    ...declarationBlock(":root", keptLight),
    ...declarationBlock('[data-mode="dark"]', keptDark),
    ...themeBlocks,
    ...declarationBlock("@theme inline", themeLines),
    "/* kolam:migrate end */",
  ];
  const inserted = `${[...generated.slice(0, -1), ...compat].join("\n")}\n`.replace(/\n/g, eol);
  if (!generated.at(-2)?.startsWith(themeBlockEnd)) {
    throw new Error("The generated theme block has no end marker.");
  }

  const edits: { start: number; end: number; text: string }[] = [];
  for (const block of theme.blocks) {
    const decls = declarations(css.slice(block.bodyStart, block.bodyEnd));
    if (!decls.some((d) => d.name in map) && !selectorKind(block.prelude)?.kind.startsWith("theme"))
      continue;
    edits.push({
      start: block.start,
      end: block.end,
      text: commentOut(css.slice(block.start, block.end)),
    });
  }
  for (const { block } of theme.themeBlocks) {
    edits.push({
      start: block.start,
      end: block.end,
      text: commentOut(css.slice(block.start, block.end)),
    });
  }
  if (theme.darkVariant) {
    const { start, end } = theme.darkVariant;
    edits.push({ start, end, text: commentOut(css.slice(start, end)) });
  }

  const blank = css.replace(/\/\*[\s\S]*?\*\//g, (m) => " ".repeat(m.length));
  let at = 0;
  for (const match of blank.matchAll(/^@import\b[^;]*;[^\n]*(?:\n|$)/gm)) {
    at = match.index + match[0].length;
  }
  const before = css.slice(0, at);
  const lead = before === "" || before.endsWith("\n") ? "" : eol;
  edits.push({ start: at, end: at, text: `${lead}${inserted}` });

  let out = css;
  for (const edit of edits.sort((a, b) => b.start - a.start || b.end - a.end)) {
    out = `${out.slice(0, edit.start)}${edit.text}${out.slice(edit.end)}`;
  }
  return { css: out, plan, warnings: contrastWarnings(base, values), themes: themeNames };
}

/** True when the stylesheet already has a Kolam theme block. */
export function hasKolamBlock(css: string): boolean {
  return /\/\* kolam:theme [\w:-]+ \*\//.test(css);
}
