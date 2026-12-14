import { contrastRatio, roundDown, type Tokens } from "@kolamui/tokens";

/**
 * The token reference: every token of `@kolamui/tokens`, grouped by the reference page's tabs,
 * with its values, its Tailwind class and what it is for. Built from the tokens at build time, so a
 * new token shows up without editing the page.
 */

export const tokenTabs = [
  "colour",
  "type",
  "space",
  "radius",
  "shadow",
  "look",
  "layout",
  "motion",
] as const;
export type TokenTab = (typeof tokenTabs)[number];

export const tokenTabLabels: Record<TokenTab, string> = {
  colour: "Colour",
  type: "Type",
  space: "Space & size",
  radius: "Radius",
  shadow: "Shadow",
  look: "Look",
  layout: "Layout",
  motion: "Motion",
};

export interface TokenRow {
  /** The CSS variable (`--background`), the class of a type style (`.h1`), or a JavaScript-only value. */
  token: string;
  /** The token's name in tokens.json, for checks. */
  name: string;
  /** One value for every mode. */
  value?: string;
  /** Values per colour mode. */
  light?: string;
  dark?: string;
  /** The high-contrast value, when it differs from the light one. */
  contrast?: string;
  /** Shows a colour swatch beside each value. */
  swatch?: boolean;
  /** The Tailwind class, or an empty string when Tailwind has none. */
  tailwind: string;
  usedFor: string;
  /**
   * A look token reset to `initial` in high contrast and with reduced transparency, so the
   * theme's solid value shows (`contrast` is then `initial`).
   */
  solid?: boolean;
  /** A value someone changed on the page, such as with a looks showcase slider. */
  changed?: boolean;
}

/** A group of token rows with its own heading and table, such as a look's Cards tokens. */
export interface TokenGroup {
  id: string;
  title: string;
  rows: TokenRow[];
  /** Starts closed behind a trigger; `note` says why, such as "rarely changed". */
  collapsed?: boolean;
  note?: string;
}

/** One token a look sets, with its dark value and whether it turns solid. */
export interface LookTokenValue {
  /** The CSS variable, with its leading `--`. */
  name: string;
  value: string;
  dark?: string;
  solid: boolean;
}

/** Look tokens that hold a colour or a fill, which get a swatch. */
const lookFill = /(?:-bg|-color|-fg|-backdrop|-indicator)$/;

const title = (key: string) => {
  const words = key.replace(/-/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
};

/**
 * What each look token is for, from tokens.json: a look-wide token's usage, or the component a
 * component token belongs to and what it falls back to.
 */
export function lookTokenUsage(tokens: Tokens): Map<string, string> {
  const usage = new Map<string, string>();
  for (const token of tokens.look.tokens) usage.set(cssVar(token.name), token.usage);
  for (const [component, group] of Object.entries(tokens.look.componentTokens)) {
    if (typeof group === "string") continue;
    for (const [name, fallback] of Object.entries(group)) {
      usage.set(cssVar(name), `${title(component)}. Falls back to ${fallback}.`);
    }
  }
  return usage;
}

/** A look token as a row of the token tables: its value, its dark value and its HC reset. */
export function lookTokenRow(token: LookTokenValue, usage: ReadonlyMap<string, string>): TokenRow {
  const values =
    token.dark !== undefined && token.dark !== token.value
      ? { light: token.value, dark: token.dark }
      : { value: token.value };
  return {
    token: token.name,
    name: token.name.replace(/^--/, ""),
    ...values,
    ...(token.solid ? { contrast: "initial", solid: true } : {}),
    ...(lookFill.test(token.name) ? { swatch: true } : {}),
    tailwind: "",
    usedFor: usage.get(token.name) ?? "",
  };
}

/** A look's token groups as the token tables show them, one section each. */
export function lookTokenGroups(
  groups: readonly { name: string; tokens: readonly LookTokenValue[] }[],
  tokens: Tokens,
): TokenGroup[] {
  const usage = lookTokenUsage(tokens);
  return groups.map((group) => ({
    id: group.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    title: group.name,
    rows: group.tokens.map((token) => lookTokenRow(token, usage)),
  }));
}

/** Tokens the Layout tab lists, wherever tokens.json keeps them. */
const layoutSizes = [
  "container",
  "prose",
  "size-prose",
  "sidebar-width",
  "sidebar-collapsed",
  "docs-nav-width",
];
const layoutColours = ["inset-ground"];

/**
 * The usage note's first phrase: up to the first colon or full stop, and to the first comma when
 * that is still long.
 */
export function shortUsage(usage: string): string {
  let text = usage.split(/[:.](?:\s|$)/)[0]?.trim() ?? usage;
  if (text.length > 40 && text.includes(",")) text = text.split(",")[0]?.trim() ?? text;
  return text;
}

/** Splits a CSS value at the commas outside `depth` levels of brackets. */
function splitAtDepth(value: string, depth: number): string[] {
  const parts: string[] = [];
  let level = 0;
  let start = 0;
  for (let i = 0; i < value.length; i++) {
    const char = value[i];
    if (char === "(") level++;
    else if (char === ")") level--;
    else if (char === "," && level === depth) {
      parts.push(value.slice(start, i).trim());
      start = i + 1;
    }
  }
  parts.push(value.slice(start).trim());
  return parts;
}

/**
 * A long CSS value as lines to show in a table: one line per comma-separated layer, and a layer
 * still longer than `max` broken at its own function's commas with the arguments indented, so a
 * gradient stack reads layer by layer instead of breaking mid-word. A value up to `max` is one
 * line.
 */
export function cssValueLines(value: string, max = 64): string[] {
  if (value.length <= max) return [value];
  const layers = splitAtDepth(value, 0);
  const lines: string[] = [];
  layers.forEach((layer, index) => {
    const comma = index < layers.length - 1 ? "," : "";
    const call = /^([\w-]+)\((.*)\)$/s.exec(layer);
    if (layer.length + comma.length <= max || !call) {
      lines.push(layer + comma);
      return;
    }
    const args = splitAtDepth(call[2] ?? "", 0);
    args.forEach((arg, at) => {
      const first = at === 0;
      const last = at === args.length - 1;
      lines.push(`${first ? `${call[1]}(` : "  "}${arg}${last ? `)${comma}` : ","}`);
    });
  });
  return lines;
}

function colourClass(name: string, role: string): string {
  if (/foreground$|-text$/.test(name) || role === "text" || role === "icon") return `text-${name}`;
  if (role === "border") return `border-${name}`;
  if (role === "focus") return `ring-${name}`;
  return `bg-${name}`;
}

function moded(value: string | { light: string; dark: string; contrast?: string }) {
  if (typeof value === "string") return { value };
  return {
    light: value.light,
    dark: value.dark,
    ...(value.contrast && value.contrast !== value.light ? { contrast: value.contrast } : {}),
  };
}

const cssVar = (name: string) => `--${name}`;

/** Every token, by tab. */
export function tokenReference(tokens: Tokens): Record<TokenTab, TokenRow[]> {
  const colourByName = new Map(tokens.color.tokens.map((token) => [token.name, token]));
  const colourRow = (name: string): TokenRow => {
    const token = colourByName.get(name);
    if (!token) throw new Error(`No colour token "${name}".`);
    let usedFor = shortUsage(token.usage);
    const ground = token.check?.grounds[0];
    const groundValue = ground ? colourByName.get(ground)?.value.light : undefined;
    const ratio = groundValue ? contrastRatio(token.value.light, groundValue) : null;
    if (ratio !== null) usedFor = `${usedFor} (${roundDown(ratio).toFixed(1)}:1)`;
    return {
      token: cssVar(token.name),
      name: token.name,
      ...moded(token.value),
      swatch: true,
      tailwind: colourClass(token.name, token.role),
      usedFor,
    };
  };

  const sizeClass = (name: string) =>
    name.startsWith("icon-")
      ? `size-${name}`
      : /^control|^chip/.test(name)
        ? `h-${name}`
        : `w-${name}`;
  const spaceClass = (name: string, value: string) => {
    const step = name.replace(/^space-/, "");
    const px = Number.parseFloat(value);
    return value.endsWith("px") && px / 4 === Number(step) ? `p-${step}` : `p-(${cssVar(name)})`;
  };
  const layoutClass: Record<string, string> = {
    container: "max-w-page",
    "size-prose": "max-w-prose",
    "sidebar-width": "w-sidebar-width",
    "sidebar-collapsed": "w-sidebar-collapsed",
    "docs-nav-width": "w-docs-nav-width",
    "inset-gutter": "gap-inset-gutter",
    "layout-style": "inset:",
  };
  const densityClass: Record<string, string> = {
    "control-h": "h-control",
    "card-padding": "p-card-padding",
    "table-row": "h-table-row",
  };
  const densityModes = Object.entries(tokens.density.modes);
  const densityDefault = tokens.density.modes[tokens.density.default] ?? {};
  const aliasRow = (alias: Tokens["aliases"]["tokens"][number], tailwind: string): TokenRow => ({
    token: cssVar(alias.name),
    name: alias.name,
    value: `var(${cssVar(alias.to)})`,
    tailwind,
    usedFor: alias.usage,
  });
  const aliases = (prefix: string) =>
    tokens.aliases.tokens.filter((alias) => alias.name.startsWith(prefix));

  return {
    colour: [
      ...tokens.color.tokens
        .filter((t) => !layoutColours.includes(t.name))
        .map((t) => colourRow(t.name)),
      ...tokens.opacity.tokens.map((t) => ({
        token: cssVar(t.name),
        name: t.name,
        ...moded(t.value),
        tailwind: `opacity-(${cssVar(t.name)})`,
        usedFor: t.usage,
      })),
      ...tokens.chart.tokens.map((t) => ({
        token: cssVar(t.name),
        name: t.name,
        value: t.value,
        tailwind: "",
        usedFor: t.usage,
      })),
    ],
    type: [
      ...Object.entries(tokens.type.families).map(([family, stack]) => ({
        token: cssVar(`font-${family}`),
        name: `font-${family}`,
        value: stack,
        tailwind: `font-${family}`,
        usedFor: family === "mono" ? "Code, terminals and figures" : "Every other text",
      })),
      ...tokens.type.groups.flatMap((group) =>
        group.styles.map((style) => ({
          token: `.${style.name}`,
          name: style.name,
          value: `${style.fontSize} / ${style.lineHeight} · ${style.fontWeight}`,
          tailwind: style.name,
          usedFor: style.usage,
        })),
      ),
    ],
    space: [
      ...tokens.spacing.tokens.map((t) => ({
        token: cssVar(t.name),
        name: t.name,
        value: t.value,
        tailwind: spaceClass(t.name, t.value),
        usedFor: t.usage,
      })),
      ...tokens.size.tokens
        .filter((t) => !layoutSizes.includes(t.name))
        .map((t) => ({
          token: cssVar(t.name),
          name: t.name,
          value: t.value,
          tailwind: sizeClass(t.name),
          usedFor: t.usage,
        })),
      ...Object.entries(densityDefault).map(([name, value]) => ({
        token: cssVar(name),
        name,
        value: `${value} (${densityModes
          .filter(([id]) => id !== tokens.density.default)
          .map(([id, values]) => `${id} ${values[name]}`)
          .join(", ")})`,
        tailwind: densityClass[name] ?? `(${cssVar(name)})`,
        usedFor: `Follows the density: ${tokens.density.note.split(". ")[0]}.`,
      })),
      {
        token: cssVar("touch-min"),
        name: "touch-min",
        value: tokens.density.touchMin,
        tailwind: "min-h-touch-min",
        usedFor: "The smallest hit area on touch screens.",
      },
      ...aliases("control-h-").map((alias) => aliasRow(alias, `h-(${cssVar(alias.name)})`)),
    ],
    radius: [
      ...tokens.radius.tokens.map((t) => ({
        token: cssVar(t.name),
        name: t.name,
        value: t.value,
        tailwind: `rounded-${t.name.replace(/^radius-/, "")}`,
        usedFor: t.usage,
      })),
      ...aliases("radius-").map((alias) =>
        aliasRow(alias, `rounded-${alias.name.replace(/^radius-/, "")}`),
      ),
    ],
    shadow: [
      ...tokens.shadow.tokens.map((t) => ({
        token: cssVar(t.name),
        name: t.name,
        ...moded(t.value),
        tailwind: t.name.startsWith("shadow-") ? t.name : `shadow-${t.name}`,
        usedFor: t.usage,
      })),
      ...tokens.focus.tokens.map((t) => ({
        token: cssVar(t.name),
        name: t.name,
        ...moded(t.value),
        tailwind: "",
        usedFor: t.usage,
      })),
      ...aliases("shadow-").map((alias) => aliasRow(alias, alias.name)),
    ],
    // Look-wide tokens: borders, control weight, state layers and glass. Their values are the
    // defaults components fall back to; a look sets them, and nothing is written until it does.
    look: tokens.look.tokens.map((t) => ({
      token: cssVar(t.name),
      name: t.name,
      value: t.value,
      tailwind: "",
      usedFor: t.usage,
    })),
    layout: [
      ...tokens.layout.tokens.map((t) => ({
        token: cssVar(t.name),
        name: t.name,
        value: t.options ? `${t.value} (${t.options.join(" or ")})` : t.value,
        tailwind: layoutClass[t.name] ?? "",
        usedFor: t.usage,
      })),
      ...layoutColours.filter((name) => colourByName.has(name)).map(colourRow),
      ...tokens.size.tokens
        .filter((t) => layoutSizes.includes(t.name))
        .map((t) => ({
          token: cssVar(t.name),
          name: t.name,
          value: t.value,
          tailwind: layoutClass[t.name] ?? `max-w-(${cssVar(t.name)})`,
          usedFor: t.usage,
        })),
      ...tokens.zIndex.tokens.map((t) => ({
        token: cssVar(t.name),
        name: t.name,
        value: t.value,
        tailwind: `z-(${cssVar(t.name)})`,
        usedFor: t.usage,
      })),
    ],
    motion: [
      ...tokens.motion.duration.map((t) => ({
        token: cssVar(t.name),
        name: t.name,
        value: t.value,
        tailwind: `duration-(${cssVar(t.name)})`,
        usedFor: t.usage,
      })),
      ...tokens.motion.easing.map((t) => ({
        token: cssVar(t.name),
        name: t.name,
        value: t.value,
        tailwind: t.name,
        usedFor: t.usage,
      })),
      ...tokens.motion.spring.map((t) => ({
        token: cssVar(t.name),
        name: t.name,
        value: `stiffness ${t.value.stiffness}, damping ${t.value.damping}`,
        tailwind: "",
        usedFor: t.usage,
      })),
      ...tokens.motion.stagger.map((t) => ({
        // A number is read by JavaScript only and has no CSS variable.
        token: typeof t.value === "number" ? t.name : cssVar(t.name),
        name: t.name,
        value: String(t.value),
        tailwind: "",
        usedFor: t.usage,
      })),
      ...tokens.motion.depth.map((t) => ({
        token: cssVar(t.name),
        name: t.name,
        value: t.value,
        tailwind: "",
        usedFor: t.usage,
      })),
    ],
  };
}

/** The three tiers of tokens, each with an example from the tokens. */
export function tokenTiers(tokens: Tokens): { title: string; text: string; example: string }[] {
  const accent = tokens.color.tokens.find((token) => token.name === "accent");
  const [family, step] = accent?.ref?.light.split(".") ?? ["vermilion", "500"];
  const primitive = `--k-${family}-${step}`;
  const hex = (family && step && tokens.color.primitives.families[family]?.[step]) ?? "";
  return [
    {
      title: "1 · Primitive",
      text: "Raw values with no meaning.",
      example: `${primitive}: ${hex}`,
    },
    {
      title: "2 · Semantic",
      text: "What a value is for. Themes swap these.",
      example: `--accent: var(${primitive})`,
    },
    {
      title: "3 · Component",
      text: "One part of one component. Optional.",
      example: "--button-radius: var(--radius-md)",
    },
  ];
}

/**
 * The colour tab's groups, in order. The first five are the colours people use in their own code;
 * the rest follow the theme on their own and start collapsed.
 */
export const colourGroups = [
  {
    id: "grounds",
    title: "Grounds and surfaces",
    names: [
      "background",
      "background-sunken",
      "surface",
      "surface-2",
      "popover",
      "muted",
      "sidebar",
    ],
  },
  {
    id: "text",
    title: "Text",
    names: ["foreground", "muted-foreground", "faint-foreground", "placeholder"],
  },
  {
    id: "brand",
    title: "Primary and accent",
    names: [
      "primary",
      "primary-hover",
      "primary-foreground",
      "accent",
      "accent-hover",
      "accent-foreground",
      "accent-text",
      "accent-subtle",
    ],
  },
  {
    id: "states",
    title: "Borders, hover and focus",
    names: [
      "border",
      "input",
      "input-hover",
      "hover",
      "muted-hover",
      "nav-active",
      "ring",
      "ring-soft",
    ],
  },
  { id: "status", title: "Status", pattern: /^(danger|success|warning|info)(-|$)/ },
  { id: "code", title: "Code", pattern: /^code(-|$)/, collapsed: true },
  { id: "data", title: "Charts and avatars", pattern: /^(chart|avatar)-/, collapsed: true },
  { id: "component", title: "Component-specific", collapsed: true },
] as const satisfies readonly {
  id: string;
  title: string;
  names?: readonly string[];
  pattern?: RegExp;
  collapsed?: boolean;
}[];

export type ColourGroupId = (typeof colourGroups)[number]["id"];

/** The colour rows by group, in the groups' order; a colour no group names is component-specific. */
export function groupColourRows(
  rows: TokenRow[],
): { id: ColourGroupId; title: string; collapsed: boolean; rows: TokenRow[] }[] {
  const groupOf = (name: string): ColourGroupId => {
    for (const group of colourGroups) {
      if ("names" in group && (group.names as readonly string[]).includes(name)) return group.id;
      if ("pattern" in group && group.pattern.test(name)) return group.id;
    }
    return "component";
  };
  return colourGroups
    .map((group) => ({
      id: group.id,
      title: group.title,
      collapsed: "collapsed" in group && group.collapsed === true,
      rows: rows.filter((row) => groupOf(row.name) === group.id),
    }))
    .filter((group) => group.rows.length > 0);
}
