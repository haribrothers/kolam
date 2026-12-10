import {
  generateLookBlock,
  lookHints,
  type MotionScheme,
  motionSchemeDeclarations,
  motionSchemes,
  type Tokens,
  withSeeThroughContrast,
} from "@kolamui/tokens";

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
}

/** The token groups, in the order the panel lists them, by name prefix. */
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

/** The token panel's groups for a look's tokens, each token with its dark and solid marks. */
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
  const order = [...groupOrder.map(([name]) => name), "Other"];
  return order
    .filter((name) => groups.has(name))
    .map((name) => ({ name, tokens: groups.get(name) ?? [] }));
}

const effectNames: Record<string, string> = {
  specular: "moving highlight",
  ripple: "ripple",
  "liquid-glass": "liquid refraction",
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
    return [
      {
        id,
        name: look.name,
        summary: look.summary,
        groups: tokenGroups(resolved.tokens, resolved.darkTokens ?? {}, resolved.solid),
        count: Object.keys(resolved.tokens).length,
        hints: Object.fromEntries(lookHints(resolved)),
        ...(suggestion ? { suggestion } : {}),
        block: generateLookBlock(look),
      },
    ];
  });
  const glass = tokens.looks.items.find((item) => item.id === "glass");
  const glassTokens = glass ? withSeeThroughContrast(glass).tokens : {};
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
  };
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
