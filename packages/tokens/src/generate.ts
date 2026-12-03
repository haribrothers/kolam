import type {
  ColorToken,
  ModedToken,
  ModeValues,
  SpringToken,
  StaggerToken,
  StaticToken,
  Tokens,
  TypeStyle,
} from "./types";

type Mode = keyof ModeValues;

/** Theme id of the light-only high-contrast theme: the kolam light values with the contrast set applied. */
export const HIGH_CONTRAST_THEME = "high-contrast";

const INDENT = "  ";
const SPRING_COMMENT = "/* stiffness damping, read by @kolamui/motion */";

/** A CSS custom property name. Dots (as in `space-1.5`) are escaped. */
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

function block(selector: string, declarations: string[], depth = 0): string[] {
  const pad = INDENT.repeat(depth);
  return [`${pad}${selector} {`, ...declarations.map((d) => `${pad}${INDENT}${d}`), `${pad}}`];
}

function inlineBlock(selector: string, declarations: string[]): string {
  return `${selector} { ${declarations.join(" ")} }`;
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

function staticDeclarations(list: StaticToken[]): string[] {
  return list.map((t) => decl(t.name, t.value));
}

function springDeclaration(token: SpringToken): string {
  const { stiffness, damping } = token.value;
  return `${decl(token.name, `${stiffness} ${damping}`)} ${SPRING_COMMENT}`;
}

function staggerDeclarations(list: StaggerToken[]): string[] {
  // Numeric values (such as stagger-max) are read by JavaScript only.
  const out: string[] = [];
  for (const t of list) {
    if (typeof t.value === "string") out.push(decl(t.name, t.value));
  }
  return out;
}

function modedStaticDeclarations(list: ModedToken[]): string[] {
  const out: string[] = [];
  for (const t of list) {
    if (typeof t.value === "string") out.push(decl(t.name, t.value));
  }
  return out;
}

function kebab(key: string): string {
  return key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
}

/** Tokens that do not change with the colour mode, written once on :root. */
function rootDeclarations(tokens: Tokens): string[] {
  const { density, motion } = tokens;
  const defaultDensity = density.modes[density.default];
  if (!defaultDensity) {
    throw new Error(`Density "${density.default}" is not one of the density modes.`);
  }
  return [
    ...staticDeclarations(tokens.spacing.tokens),
    ...staticDeclarations(tokens.radius.tokens),
    ...staticDeclarations(tokens.size.tokens),
    ...modedStaticDeclarations(tokens.focus.tokens),
    decl(kebab("touchMin"), density.touchMin),
    ...Object.entries(defaultDensity).map(([name, value]) => decl(name, value)),
    ...staticDeclarations(tokens.layout.tokens),
    ...staticDeclarations(tokens.chart.tokens),
    ...staticDeclarations(motion.duration),
    ...staticDeclarations(motion.easing),
    ...motion.spring.map(springDeclaration),
    ...staggerDeclarations(motion.stagger),
    ...staticDeclarations(tokens.zIndex.tokens),
    ...modedStaticDeclarations(tokens.opacity.tokens),
    ...Object.entries(tokens.type.families).map(([family, stack]) => decl(`font-${family}`, stack)),
    ...tokens.aliases.tokens.map((a) => decl(a.name, `var(${cssVar(a.to)})`)),
  ];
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

/**
 * Generates the CSS variables for a token set: primitives, light and dark modes (by attribute and
 * by OS colour scheme), the high-contrast theme and prefers-contrast overrides, the mode-independent
 * tokens, density and radius settings, and the typography classes.
 */
export function generateCss(tokens: Tokens): string {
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
    ...block(":root", primitiveDeclarations(tokens)),
    comment(
      "Modes use :where() so that any [data-theme] block outranks them. data-mode works on any element and scopes that subtree.",
    ),
    ...block(':where(:root, [data-mode="light"])', light),
    ...block(':where([data-mode="dark"])', dark),
    "@media (prefers-color-scheme: dark) {",
    ...block(':where(:root:not([data-mode="light"]))', dark, 1),
    "}",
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
    ...block(":root", rootDeclarations(tokens)),
    ...densityRules(tokens),
    comment(
      `Hit areas: components keep a ${tokens.density.touchMin} minimum hit area under @media (pointer: coarse), whatever the density.`,
    ),
    ...radiusRules(tokens),
    ...typeRules(tokens),
  ];
  return `${lines.join("\n")}\n`;
}
