import type { ColorToken, ModedToken, ModeValues, SpringToken, Tokens, TypeStyle } from "./types";

type Mode = keyof ModeValues;

/** Theme id of the light-only high-contrast theme: the kolam light values with the contrast set applied. */
export const HIGH_CONTRAST_THEME = "high-contrast";

const INDENT = "  ";
const SPRING_COMMENT = "/* stiffness damping, read by @kolamui/motion */";

/** A CSS custom property name. Dots (as in `space-1.5`) are escaped. */
/**
 * Values in written CSS as CSS formatters print them, so a project's formatter leaves the
 * generated blocks alone: hex colours in lower case, a space after each comma inside a colour
 * function, and a zero before a decimal point. Token values keep their form in tokens.json.
 */
export function lowerHex(css: string): string {
  return css
    .replace(/#[0-9A-Fa-f]{3,8}\b/g, (hex) => hex.toLowerCase())
    .replace(/\b(rgba?|hsla?)\(([^)]*)\)/g, (_m, fn: string, args: string) => {
      return `${fn}(${args
        .split(",")
        .map((a) => a.trim())
        .join(", ")})`;
    })
    .replace(/(^|[\s(,:-])\.(\d)/gm, "$10.$2");
}

export function cssVar(name: string): string {
  return `--${name.replaceAll(".", "\\.")}`;
}

/** `stone.900` -> `var(--k-stone-900)` */
function primitiveVar(ref: string): string {
  return `var(--k-${ref.replace(".", "-")})`;
}

function decl(name: string, value: string): string {
  return `${cssVar(name)}: ${value};`;
}

/** A selector list split at its top-level commas: one selector a line, as CSS formatters print it. */
export function selectorLines(selector: string, pad: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < selector.length; i++) {
    const c = selector[i];
    if (c === "(" || c === "[") depth++;
    else if (c === ")" || c === "]") depth--;
    else if (c === "," && depth === 0) {
      parts.push(selector.slice(start, i).trim());
      start = i + 1;
    }
  }
  parts.push(selector.slice(start).trim());
  return parts.map((part, i) => `${pad}${part}${i === parts.length - 1 ? " {" : ","}`);
}

function block(selector: string, declarations: string[], depth = 0): string[] {
  const pad = INDENT.repeat(depth);
  return [
    ...selectorLines(selector, pad),
    ...declarations.map((d) => `${pad}${INDENT}${d}`),
    `${pad}}`,
  ];
}

/** The line width formatters use (Biome and Prettier as Kolam sets them). */
const LINE_WIDTH = 100;

/**
 * A declaration on one line, or, once it would pass the line width, its comma-separated values on
 * the lines after the property, filled up to the width, as formatters write a long font stack.
 */
function declarationLines(declaration: string, indent: string): string[] {
  const oneLine = `${indent}${declaration}`;
  const match = /^(--[\w-]+|[a-z-]+):\s(.+);$/.exec(declaration);
  if (oneLine.length <= LINE_WIDTH || !match) return [oneLine];
  const values = splitTopLevel(match[2] as string);
  if (values.length < 2) return [oneLine];
  const inner = `${indent}${INDENT}`;
  const lines: string[] = [];
  let line = "";
  values.forEach((value, i) => {
    const piece = `${value}${i === values.length - 1 ? ";" : ","}`;
    const next = line ? `${line} ${piece}` : piece;
    if (line && inner.length + next.length > LINE_WIDTH) {
      lines.push(`${inner}${line}`);
      line = piece;
    } else {
      line = next;
    }
  });
  lines.push(`${inner}${line}`);
  return [`${indent}${match[1]}:`, ...lines];
}

/** A value list split at its top-level commas: commas inside parentheses or quotes stay. */
function splitTopLevel(value: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quote = "";
  let current = "";
  for (const char of value) {
    if (quote) {
      if (char === quote) quote = "";
    } else if (char === '"' || char === "'") {
      quote = char;
    } else if (char === "(") {
      depth++;
    } else if (char === ")") {
      depth--;
    } else if (char === "," && depth === 0) {
      parts.push(current.trim());
      current = "";
      continue;
    }
    current += char;
  }
  parts.push(current.trim());
  return parts;
}

function inlineBlock(selector: string, declarations: string[]): string {
  return block(selector, declarations).join("\n");
}

function comment(text: string): string {
  return `/* ${text} */`;
}

function isModeValues(value: unknown): value is ModeValues {
  return typeof value === "object" && value !== null && "light" in value && "dark" in value;
}

/** A token that changes with the colour mode: every colour token, plus moded shadows, focus and opacity. */
interface ModeVariable {
  name: string;
  value: ModeValues;
  ref?: ModeValues;
}

function modeVariables(tokens: Tokens): ModeVariable[] {
  const others: ModedToken[] = [
    ...tokens.shadow.tokens,
    ...tokens.focus.tokens,
    ...tokens.opacity.tokens,
  ];
  const moded: ModeVariable[] = [];
  for (const token of others) {
    if (isModeValues(token.value)) moded.push({ name: token.name, value: token.value });
  }
  return [...tokens.color.tokens.map(colorVariable), ...moded];
}

function colorVariable(token: ColorToken): ModeVariable {
  return token.ref
    ? { name: token.name, value: token.value, ref: token.ref }
    : { name: token.name, value: token.value };
}

function hasContrast(variable: ModeVariable): boolean {
  return variable.value.contrast !== undefined || variable.ref?.contrast !== undefined;
}

/** The CSS value of a token in one mode: a primitive var() when it has a ref, else the literal. */
function resolve(variable: ModeVariable, mode: Mode): string {
  const ref = variable.ref?.[mode];
  if (ref !== undefined) return primitiveVar(ref);
  const value = variable.value[mode];
  if (value === undefined) {
    throw new Error(`Token "${variable.name}" has no ${mode} value.`);
  }
  return value;
}

/** The declarations of every mode-dependent token in one mode, as a theme block writes them. */
export function semanticDeclarations(tokens: Tokens, mode: Mode): string[] {
  return modeDeclarations(modeVariables(tokens), mode);
}

/** The primitive declarations of some colour families (`--k-<family>-<step>`). */
export function familyDeclarations(families: Record<string, Record<string, string>>): string[] {
  const out: string[] = [];
  for (const [family, steps] of Object.entries(families)) {
    const ordered = Object.entries(steps).sort(([a], [b]) => Number(a) - Number(b));
    for (const [step, hex] of ordered) out.push(decl(`k-${family}-${step}`, hex));
  }
  return out;
}

function modeDeclarations(variables: ModeVariable[], mode: Mode): string[] {
  return variables.map((v) => decl(v.name, resolve(v, mode)));
}

function primitiveDeclarations(tokens: Tokens): string[] {
  const out: string[] = [];
  for (const [family, steps] of Object.entries(tokens.color.primitives.families)) {
    const ordered = Object.entries(steps).sort(([a], [b]) => Number(a) - Number(b));
    for (const [step, hex] of ordered) out.push(decl(`k-${family}-${step}`, hex));
  }
  return out;
}

function springDeclaration(token: SpringToken): string {
  const { stiffness, damping } = token.value;
  return `${decl(token.name, `${stiffness} ${damping}`)} ${SPRING_COMMENT}`;
}

function kebab(key: string): string {
  return key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
}

export interface CssOptions {
  /**
   * Write every value that doesn't change with the mode as a `--k-` primitive and point the
   * canonical name at it (`--radius-lg: var(--k-radius-lg)`), as in a project's theme block.
   */
  prefixed?: boolean;
  /** A radius setting whose scale replaces the default radius values. */
  radius?: keyof Omit<Tokens["radius"]["settings"], "rule">;
  /** Write the `data-radius` rules that preview other radius settings (default true). */
  radiusPreviews?: boolean;
}

type RootEntry = { name: string; value: string; primitive: boolean } | { raw: string };

/**
 * Every :root entry that doesn't change with the colour mode, in output order. `primitive` entries
 * become `--k-` primitives in a prefixed build; the density defaults, springs and aliases don't.
 */
function rootEntries(tokens: Tokens, options: CssOptions): RootEntry[] {
  const { density, motion } = tokens;
  const defaultDensity = density.modes[density.default];
  if (!defaultDensity) {
    throw new Error(`Density "${density.default}" is not one of the density modes.`);
  }
  const radiusScale = options.radius ? tokens.radius.settings[options.radius] : undefined;
  const value = (name: string, v: string): RootEntry => ({ name, value: v, primitive: true });
  const statics = (list: { name: string; value: string | number | object }[]) =>
    list.flatMap((t) => (typeof t.value === "string" ? [value(t.name, t.value)] : []));
  return [
    ...statics(tokens.spacing.tokens),
    ...tokens.radius.tokens.map((t) => value(t.name, radiusScale?.[t.name] ?? t.value)),
    ...statics(tokens.size.tokens),
    ...statics(tokens.focus.tokens),
    value(kebab("touchMin"), density.touchMin),
    ...Object.entries(defaultDensity).map(([name, v]) => ({ name, value: v, primitive: false })),
    ...statics(tokens.layout.tokens),
    ...statics(tokens.chart.tokens),
    ...statics(motion.duration),
    ...statics(motion.easing),
    ...motion.spring.map((t) => ({ raw: springDeclaration(t) })),
    ...statics(motion.stagger),
    ...statics(motion.depth),
    // Moment tokens are written as they are, so a project overrides one by its own name.
    ...motion.moments.tokens.map((t) => ({ raw: decl(t.name, t.value) })),
    ...statics(tokens.zIndex.tokens),
    ...statics(tokens.opacity.tokens),
    ...Object.entries(tokens.type.families).map(([family, stack]) =>
      value(`font-${family}`, stack),
    ),
    ...tokens.aliases.tokens.map((a) => ({ raw: decl(a.name, `var(${cssVar(a.to)})`) })),
  ];
}

/** Tokens that do not change with the colour mode, written once on :root. */
function rootDeclarations(tokens: Tokens, options: CssOptions): string[] {
  return rootEntries(tokens, options).map((entry) => {
    if ("raw" in entry) return entry.raw;
    return decl(
      entry.name,
      options.prefixed && entry.primitive ? `var(${cssVar(`k-${entry.name}`)})` : entry.value,
    );
  });
}

/** The `--k-` primitives of a prefixed build: every value that doesn't change with the mode. */
function prefixedPrimitives(tokens: Tokens, options: CssOptions): string[] {
  return rootEntries(tokens, options).flatMap((entry) =>
    "raw" in entry || !entry.primitive ? [] : [decl(`k-${entry.name}`, entry.value)],
  );
}

function densityRules(tokens: Tokens): string[] {
  const { density } = tokens;
  const entries = Object.entries(density.modes);
  // The default density comes last so it reads as the reset.
  const ordered = [
    ...entries.filter(([id]) => id !== density.default),
    ...entries.filter(([id]) => id === density.default),
  ];
  return ordered.map(([id, values]) =>
    inlineBlock(
      `[data-density="${id}"]`,
      Object.entries(values).map(([name, value]) => decl(name, value)),
    ),
  );
}

function radiusRules(tokens: Tokens): string[] {
  const base = new Map(tokens.radius.tokens.map((t) => [t.name, t.value]));
  const out: string[] = [];
  for (const [id, scale] of Object.entries(tokens.radius.settings)) {
    if (typeof scale !== "object") continue;
    const entries = Object.entries(scale);
    // The setting that matches the default token values is already on :root.
    if (entries.every(([name, value]) => base.get(name) === value)) continue;
    out.push(
      comment(
        `radius "${id}": kolam init writes these values into the project theme block; data-radius is only for previews such as the docs demo.`,
      ),
    );
    out.push(
      inlineBlock(
        `[data-radius="${id}"]`,
        entries.map(([name, value]) => decl(name, value)),
      ),
    );
  }
  return out;
}

function typeRule(style: TypeStyle, family: string): string {
  const declarations = [
    `font-family: var(${cssVar(`font-${family}`)});`,
    `font-size: ${style.fontSize};`,
    `line-height: ${style.lineHeight};`,
    `font-weight: ${style.fontWeight};`,
  ];
  if (style.letterSpacing !== undefined) {
    declarations.push(`letter-spacing: ${style.letterSpacing};`);
  }
  return inlineBlock(`.${style.name}`, declarations);
}

function typeRules(tokens: Tokens): string[] {
  return tokens.type.groups.flatMap((group) =>
    group.styles.map((style) => typeRule(style, group.family)),
  );
}

/** The languages written in Devanagari (Hindi, Marathi) or Tamil. */
const indicLangs = ":lang(hi), :lang(mr), :lang(ta)";
/** The least line height Devanagari and Tamil text gets, for their marks above and below. */
const INDIC_MIN_LINE_HEIGHT = 1.4;

/** A type style's line height as a multiple of its font size, or undefined when it can't be read. */
function lineHeightRatio(style: TypeStyle): number | undefined {
  if (typeof style.lineHeight === "number") return style.lineHeight;
  const size = Number.parseFloat(style.fontSize);
  const px = /^([\d.]+)px$/.exec(style.lineHeight);
  if (px && size > 0) return Number(px[1]) / size;
  const plain = Number(style.lineHeight);
  return Number.isFinite(plain) ? plain : undefined;
}

/**
 * Devanagari and Tamil text in Hindi, Marathi or Tamil: no letter-spacing (tracking breaks the
 * joined letters apart) and a line height of at least 1.4 at every size, so the marks above and
 * below the line don't collide. Tracking a parent sets is reset too.
 */
function indicRules(tokens: Tokens): string[] {
  const rules = [inlineBlock(`:where(${indicLangs})`, ["letter-spacing: 0;"])];
  for (const group of tokens.type.groups) {
    for (const style of group.styles) {
      const declarations: string[] = [];
      if (style.letterSpacing !== undefined && Number.parseFloat(style.letterSpacing) !== 0) {
        declarations.push("letter-spacing: 0;");
      }
      const ratio = lineHeightRatio(style);
      if (ratio !== undefined && ratio < INDIC_MIN_LINE_HEIGHT) {
        declarations.push(`line-height: ${INDIC_MIN_LINE_HEIGHT};`);
      }
      if (declarations.length > 0) {
        rules.push(inlineBlock(`.${style.name}:is(${indicLangs})`, declarations));
      }
    }
  }
  return rules;
}

/**
 * Thin scrollbars on every scrolling box, the page included, so the browser's default never shows:
 * a 6 px rounded thumb 2 px from the edge that grows to 10 px under the pointer. The thumb reads the
 * `scrollbar-thumb` token at rest and `scrollbar-thumb-hover` under the pointer and while dragged;
 * the track is transparent at rest and takes `scrollbar-track` only under the pointer. Surfaces
 * dark in both modes (code blocks, the terminal) set those three tokens to their own text colour,
 * so a dark panel in light mode keeps a light thumb. Browsers without the scrollbar
 * pseudo-elements get the thin standard one in the thumb colour on a transparent track.
 */
function scrollbarRules(): string[] {
  const thumb = `var(${cssVar("scrollbar-thumb")})`;
  const thumbHover = `var(${cssVar("scrollbar-thumb-hover")})`;
  const track = `var(${cssVar("scrollbar-track")})`;
  return [
    comment(
      "Scrollbars: thin and in the scrollbar tokens everywhere, so the browser's default never shows.",
    ),
    "@supports selector(::-webkit-scrollbar) {",
    ...block("::-webkit-scrollbar", ["width: 10px;", "height: 10px;"], 1),
    ...block(
      "::-webkit-scrollbar-track, ::-webkit-scrollbar-corner",
      ["background: transparent;"],
      1,
    ),
    ...block("::-webkit-scrollbar-track:hover", [`background: ${track};`], 1),
    ...block(
      "::-webkit-scrollbar-thumb",
      [
        "min-width: 24px;",
        "min-height: 24px;",
        "border: 2px solid transparent;",
        "border-radius: 9999px;",
        `background: ${thumb} padding-box;`,
      ],
      1,
    ),
    // Dragging keeps the hover colour, so the thumb never fades while it is held.
    ...block(
      "::-webkit-scrollbar-thumb:hover, ::-webkit-scrollbar-thumb:active",
      ["border-width: 0;", `background: ${thumbHover};`],
      1,
    ),
    "}",
    "@supports not selector(::-webkit-scrollbar) {",
    ...block("*", ["scrollbar-width: thin;", `scrollbar-color: ${thumb} transparent;`], 1),
    "}",
  ];
}

/**
 * Generates the CSS variables for a token set: primitives, light and dark modes (by attribute and
 * by OS colour scheme), the high-contrast theme and prefers-contrast overrides, the mode-independent
 * tokens, density and radius settings, and the typography classes.
 */
export function generateCss(tokens: Tokens, options: CssOptions = {}): string {
  const variables = modeVariables(tokens);
  const contrast = variables.filter(hasContrast);
  const withoutContrast = variables.filter((v) => !hasContrast(v));
  const light = modeDeclarations(variables, "light");
  const dark = modeDeclarations(variables, "dark");
  const contrastOverrides = modeDeclarations(contrast, "contrast");

  const lines: string[] = [
    comment(
      `${tokens.name} design tokens, generated from tokens.json. data-theme selects a theme by id; data-mode is light or dark.`,
    ),
    ...block(":root", [
      ...primitiveDeclarations(tokens),
      ...(options.prefixed ? prefixedPrimitives(tokens, options) : []),
    ]),
    comment(
      "Modes use :where() so that any [data-theme] block outranks them. data-mode works on any element and scopes that subtree.",
    ),
    ...block(':where(:root, [data-mode="light"])', light),
    ...block(':where([data-mode="dark"])', dark),
    "@media (prefers-color-scheme: dark) {",
    ...block(':where(:root:not([data-mode="light"]))', dark, 1),
    "}",
    // Only a theme with a contrast set gets the high-contrast block and prefers-contrast rules.
    ...(contrast.length === 0
      ? []
      : [
          comment(
            "High contrast is light only: the theme block carries every value, so data-mode and the OS colour scheme never change it.",
          ),
          ...block(`[data-theme="${HIGH_CONTRAST_THEME}"]`, [
            ...modeDeclarations(withoutContrast, "light"),
            ...contrastOverrides,
          ]),
          comment("prefers-contrast: more applies the contrast overrides in light mode only."),
          "@media (prefers-contrast: more) and (prefers-color-scheme: light) {",
          ...block(':where(:root:not([data-mode="dark"]))', contrastOverrides, 1),
          "}",
          "@media (prefers-contrast: more) {",
          ...block(':where([data-mode="light"])', contrastOverrides, 1),
          "}",
        ]),
    ...block(":root", rootDeclarations(tokens, options)),
    ...densityRules(tokens),
    comment(
      `Hit areas: components keep a ${tokens.density.touchMin} minimum hit area under @media (pointer: coarse), whatever the density.`,
    ),
    ...(options.radiusPreviews === false ? [] : radiusRules(tokens)),
    ...scrollbarRules(),
    ...typeRules(tokens),
    ...indicRules(tokens),
  ];
  // kolam.css is installed as it is, so a long declaration wraps as a formatter would wrap it.
  const wrapped = lines.flatMap((line) => {
    const [, indent = "", declaration = ""] = /^(\s+)(\S.*)$/.exec(line) ?? [];
    return declaration ? declarationLines(declaration, indent) : [line];
  });
  return lowerHex(`${wrapped.join("\n")}\n`);
}
