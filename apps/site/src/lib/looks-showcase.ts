import {
  checkSeeThrough,
  generateLookBlock,
  type Look,
  lookHints,
  type MotionScheme,
  motionSchemeDeclarations,
  motionSchemes,
  type Tokens,
  withSeeThroughContrast,
} from "@kolamui/tokens";
import { lookTokenGroups, type TokenGroup } from "./token-reference.ts";

/** The looks the showcase offers, in order. */
export const showcaseLookIds = ["flat", "glass", "brutal", "material", "enterprise"] as const;
export type ShowcaseLookId = (typeof showcaseLookIds)[number];

/** One token a look sets, as the token panel lists it. */
export interface ShowcaseToken {
  name: string;
  value: string;
  /** Its value in dark mode, where that differs. */
  dark?: string;
  /** Reset to `initial` in high contrast and with reduced transparency. */
  solid: boolean;
}

export interface ShowcaseTokenGroup {
  name: string;
  tokens: ShowcaseToken[];
}

/** What a look suggests when it is picked: a radius, a motion scheme and effects. */
export interface ShowcaseSuggestion {
  /** "Glass suggests the expressive motion scheme and the moving highlight effect." */
  text: string;
  /** The commands that apply it, the `theme set` one first. */
  commands: string[];
  radius?: string;
  motionScheme?: MotionScheme;
  effects: string[];
}

export interface ShowcaseLook {
  id: ShowcaseLookId;
  name: string;
  summary: string;
  groups: ShowcaseTokenGroup[];
  /** The same groups as rows of the token tables, each token with what it is for. */
  tables: TokenGroup[];
  /** How many tokens it sets. */
  count: number;
  /** The tokens of each backdrop hint (Glass), by hint. */
  hints: Record<string, Record<string, string>>;
  suggestion?: ShowcaseSuggestion;
  /** The look block `kolam theme set look=` writes, which Copy CSS copies. */
  block: string;
}

/** The Glass values the effect sliders start from, read from the look. */
export interface SliderDefaults {
  frostBlur: number;
  tint: number;
  refraction: number;
  liquidBlur: number;
  highlightSize: number;
  highlightIntensity: number;
}

export interface LooksShowcaseData {
  looks: ShowcaseLook[];
  /** Each motion scheme's tokens, to set on the stage. */
  schemes: Record<MotionScheme, Record<string, string>>;
  sliders: SliderDefaults;
  /** The lowest Tint at which text on Glass overlays keeps 4.5:1 contrast in every theme and mode. */
  tintMinimum: number;
}

/** The token groups, by name prefix. */
const groupOrder: [string, (name: string) => boolean][] = [
  ["Page", (name) => name.startsWith("--look-")],
  ["Chrome", (name) => name.startsWith("--chrome-")],
  ["Floating controls", (name) => name.startsWith("--float-")],
  ["Shadows", (name) => name.startsWith("--hard-shadow")],
  ["Borders", (name) => name.startsWith("--border-")],
  ["Buttons", (name) => name.startsWith("--button-")],
  ["Press and hover", (name) => name.startsWith("--state-")],
  ["Fields", (name) => name.startsWith("--field-")],
  ["Cards", (name) => name.startsWith("--card-")],
  ["Overlays", (name) => name.startsWith("--overlay-") || name.startsWith("--dialog-")],
  ["Tabs", (name) => name.startsWith("--tabs-")],
  ["Effects", (name) => name.startsWith("--glass-") || name.startsWith("--specular-")],
];

/**
 * The token panel's groups for a look's tokens, each token with its dark and solid marks, in the
 * order the look data sets them.
 */
export function tokenGroups(
  tokens: Record<string, string>,
  dark: Record<string, string>,
  solid: readonly string[],
): ShowcaseTokenGroup[] {
  const groups = new Map<string, ShowcaseToken[]>();
  for (const [name, value] of Object.entries(tokens)) {
    const group = groupOrder.find(([, matches]) => matches(name))?.[0] ?? "Other";
    const list = groups.get(group) ?? [];
    list.push({
      name,
      value,
      ...(dark[name] !== undefined && dark[name] !== value ? { dark: dark[name] } : {}),
      solid: solid.includes(name),
    });
    groups.set(group, list);
  }
  // Groups follow the look data: in the order the look first sets a token of each.
  return [...groups].map(([name, tokens]) => ({ name, tokens }));
}

/** What the showcase and the docs call each effect a look suggests. */
export const effectNames: Record<string, string> = {
  specular: "moving highlight",
  ripple: "ripple",
  "glass-refraction": "liquid refraction",
};

/** A look's suggestion as a sentence and the commands that apply it, or undefined for none. */
export function suggestionFor(look: {
  id: string;
  name: string;
  suggests: Tokens["looks"]["items"][number]["suggests"];
}): ShowcaseSuggestion | undefined {
  const { radius, motionScheme, effects = [] } = look.suggests;
  const parts = [
    ...(radius ? [`radius ${radius}`] : []),
    ...(motionScheme ? [`the ${motionScheme} motion scheme`] : []),
    ...effects.map((effect) => `the ${effectNames[effect] ?? effect} effect`),
  ];
  if (parts.length === 0) return undefined;
  const list =
    parts.length === 1
      ? parts[0]
      : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
  const settings = [
    `look=${look.id}`,
    ...(radius ? [`radius=${radius}`] : []),
    ...(motionScheme ? [`motion=${motionScheme}`] : []),
  ];
  return {
    text: `${look.name} suggests ${list}.`,
    commands: [
      `npx kolamui theme set ${settings.join(" ")}`,
      ...effects.map((effect) => `npx kolamui add ${effect}`),
    ],
    ...(radius ? { radius } : {}),
    ...(motionScheme ? { motionScheme: motionScheme as MotionScheme } : {}),
    effects,
  };
}

/** The first number in a CSS value, such as 28 in `blur(28px) saturate(180%)`. */
function firstNumber(value: string | undefined, fallback: number): number {
  const match = /(-?\d+(?:\.\d+)?)/.exec(value ?? "");
  return match ? Number(match[1]) : fallback;
}

/** The percentage in a `color-mix(…, var(--popover) 66%, transparent)` value. */
function mixPercent(value: string | undefined, fallback: number): number {
  const match = /(\d+(?:\.\d+)?)%\s*,\s*transparent/.exec(value ?? "");
  return match ? Number(match[1]) : fallback;
}

/** The specular light's size when no look sets one, as specular.css draws it. */
export const defaultHighlightSize = 180;

/** Everything the looks showcase shows, read from the tokens at build time. */
export function looksShowcaseData(tokens: Tokens): LooksShowcaseData {
  const looks = showcaseLookIds.flatMap((id): ShowcaseLook[] => {
    const look = tokens.looks.items.find((item) => item.id === id);
    if (!look) return [];
    const resolved = withSeeThroughContrast(look);
    const suggestion = suggestionFor(look);
    const groups = tokenGroups(resolved.tokens, resolved.darkTokens ?? {}, resolved.solid);
    return [
      {
        id,
        name: look.name,
        summary: look.summary,
        groups,
        tables: lookTokenGroups(groups, tokens),
        count: Object.keys(resolved.tokens).length,
        hints: Object.fromEntries(lookHints(resolved)),
        ...(suggestion ? { suggestion } : {}),
        block: generateLookBlock(look),
      },
    ];
  });
  const glass = tokens.looks.items.find((item) => item.id === "glass");
  const glassTokens = glass ? withSeeThroughContrast(glass).tokens : {};
  const tintMinimum = glass ? lowestPassingTint(withSeeThroughContrast(glass)) : 0;
  return {
    looks,
    schemes: Object.fromEntries(
      motionSchemes.map((scheme) => [scheme, motionSchemeDeclarations(tokens, scheme)]),
    ) as Record<MotionScheme, Record<string, string>>,
    sliders: {
      frostBlur: firstNumber(glassTokens["--overlay-filter"], 28),
      tint: mixPercent(glassTokens["--overlay-bg"], 66),
      refraction: firstNumber(glassTokens["--glass-refraction"], 48),
      liquidBlur: firstNumber(glassTokens["--glass-liquid-blur"], 3),
      highlightSize: defaultHighlightSize,
      highlightIntensity: firstNumber(glassTokens["--specular-intensity"], 20),
    },
    tintMinimum,
  };
}

/**
 * The lowest Tint, the overlay layer's opacity, at which text on dialogs and menus still keeps
 * 4.5:1 contrast over the grounds the see-through check uses, in every built-in theme and mode.
 */
export function lowestPassingTint(glass: Look): number {
  for (let tint = 0; tint < 100; tint++) {
    const look = {
      ...glass,
      tokens: { ...glass.tokens, [sliderTokens.tint.token]: sliderTokens.tint.css(tint) },
    };
    const problems = checkSeeThrough(look);
    if (!problems.some((problem) => problem.token === sliderTokens.tint.token && !problem.hint)) {
      return tint;
    }
  }
  return 100;
}

/** The values the effect sliders hold. */
export type SliderValues = SliderDefaults;

/** Each slider's token and its CSS value for a slider value. */
export const sliderTokens: Record<
  keyof SliderValues,
  { token: string; css: (n: number) => string }
> = {
  refraction: { token: "--glass-refraction", css: (n) => String(n) },
  liquidBlur: { token: "--glass-liquid-blur", css: (n) => `${n}px` },
  frostBlur: { token: "--overlay-filter", css: (n) => `blur(${n}px) saturate(180%)` },
  tint: {
    token: "--overlay-bg",
    css: (n) => `color-mix(in oklab, var(--popover) ${n}%, transparent)`,
  },
  highlightSize: { token: "--specular-size", css: (n) => `${n}px` },
  highlightIntensity: { token: "--specular-intensity", css: (n) => `${n}%` },
};

/** The tokens of the sliders that moved from their defaults, by token name. */
export function changedSliderTokens(
  values: SliderValues,
  defaults: SliderDefaults,
): Record<string, string> {
  const changed: Record<string, string> = {};
  for (const key of Object.keys(sliderTokens) as (keyof SliderValues)[]) {
    if (values[key] === defaults[key]) continue;
    const { token, css } = sliderTokens[key];
    changed[token] = css(values[key]);
  }
  return changed;
}

/**
 * The look block with the sliders' changes: each changed token's value replaced in the block's
 * first rule, and a token the look doesn't set (`--specular-size`) added to it.
 */
export function blockWithChanges(block: string, changed: Record<string, string>): string {
  const lines = block.split("\n");
  // The look's own rule, on :root and every [data-mode] element; an @property rule may come first.
  const open = lines.indexOf("[data-mode] {");
  const close = open === -1 ? -1 : lines.indexOf("}", open);
  if (close === -1) return block;
  const added: string[] = [];
  for (const [name, value] of Object.entries(changed)) {
    const at = lines.findIndex(
      (line, index) => index > open && index < close && line.trim().startsWith(`${name}:`),
    );
    if (at === -1) added.push(`  ${name}: ${value};`);
    else lines[at] = `  ${name}: ${value};`;
  }
  lines.splice(close, 0, ...added);
  return lines.join("\n");
}

const colourValue = /^(?:rgb|color-mix|oklch|oklab|hsl|#)/;

/**
 * The token panel's groups for a look: the look's own groups with each slider change shown as a
 * changed value, and for Glass the moving highlight's size and the photo's backdrop hint as a
 * group of its own.
 */
export function panelGroups(
  look: ShowcaseLook,
  {
    changed,
    highlightSize,
    highlightMoved,
    hint,
  }: {
    changed: Record<string, string>;
    highlightSize: number;
    highlightMoved: boolean;
    hint: string;
  },
): TokenGroup[] {
  const groups = look.tables.map((group) => ({
    ...group,
    rows: group.rows.map((row) => {
      const moved = changed[row.token];
      if (moved === undefined) return row;
      const { light: _light, dark: _dark, ...rest } = row;
      return { ...rest, value: moved, changed: true };
    }),
  }));
  if (look.id !== "glass") return groups;
  groups
    .find((group) => group.title === "Effects")
    ?.rows.push({
      token: "--specular-size",
      name: "specular-size",
      value: `${highlightSize}px`,
      tailwind: "",
      usedFor: "Size of the moving highlight. Set by the specular effect, not the look.",
      ...(highlightMoved ? { changed: true } : {}),
    });
  const values = look.hints[hint] ?? {};
  groups.push({
    id: "photo",
    title: `Photo · data-backdrop="${hint}"`,
    collapsed: true,
    note: "set by the photo's hint",
    rows: Object.entries(values).map(([token, value]) => ({
      token,
      name: token.replace(/^--/, ""),
      value,
      contrast: "initial",
      solid: true,
      ...(colourValue.test(value) ? { swatch: true } : {}),
      tailwind: "",
      usedFor: `Floating controls over a photo marked data-backdrop="${hint}".`,
    })),
  });
  return groups;
}
