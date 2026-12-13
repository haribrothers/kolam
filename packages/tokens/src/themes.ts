import { accentRamp, contrastRatio, type Family, hexToOklch, tintedFamily } from "@kolamui/color";
import type { FontCategory } from "./font-catalog";
import { type FontLookup, fontPackage, indicFallbacksFor, indicOn } from "./fonts";
import type { BuiltInTheme, ColorToken, ModeValues, Tokens } from "./types";

type Mode = keyof ModeValues;

/** One colour token's value in one mode, with the primitive it points at when it has one. */
export interface ThemeValue {
  value: string;
  ref?: string;
}

/** A built-in theme's generated values, as committed to `themes/<id>.json`. */
export interface ThemeFile {
  id: string;
  name: string;
  tier: string;
  modes: "light+dark" | "light" | "dark";
  seed: BuiltInTheme["seed"];
  /** Families the theme adds: `accent` and `neutral`, written as --k-accent-* and --k-neutral-*. */
  families: Record<string, Family>;
  /** The radius scale of the seed's radius setting. */
  radius: Record<string, string>;
  /** The font stacks by role; `heading` only when the seed names a heading font. */
  fonts: { heading?: string; sans: string; mono: string };
  /** Every colour token, per mode the theme has. */
  tokens: Record<string, Partial<Record<Mode, ThemeValue>>>;
}

/** Tokens that keep their kolam values in every theme: status, chart, code and media. */
const keepsKolamValues = /^(danger|success|warning|info|chart|code|media)(-|$)/;

const neutralFamilies: Record<string, { hue: number; chroma: number } | "accent-hue"> = {
  zinc: { hue: 286, chroma: 0.006 },
  slate: { hue: 257, chroma: 0.018 },
  tinted: "accent-hue",
};

function stepsOf(family: Family): string[] {
  return Object.keys(family).sort((a, b) => Number(a) - Number(b));
}

function rgbaOf(value: string): { rgb: [number, number, number]; alpha: string } | null {
  const match = /^rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)$/.exec(value);
  if (!match) return null;
  return { rgb: [Number(match[1]), Number(match[2]), Number(match[3])], alpha: match[4] as string };
}

const hexOf = ([r, g, b]: [number, number, number]) =>
  `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`.toUpperCase();

function rgbaFromHex(hex: string, alpha: string): string {
  const n = (i: number) => Number.parseInt(hex.slice(i, i + 2), 16);
  return `rgba(${n(1)},${n(3)},${n(5)},${alpha})`;
}

const genericFamilies = new Set([
  "serif",
  "sans-serif",
  "monospace",
  "cursive",
  "fantasy",
  "system-ui",
  "ui-serif",
  "ui-sans-serif",
  "ui-monospace",
  "ui-rounded",
  "math",
  "emoji",
  "fangsong",
]);

/** The generic families that end a curated font's stack, by what the font is. */
const categoryGenerics: Record<FontCategory, string[]> = {
  sans: ["system-ui", "sans-serif"],
  serif: ["ui-serif", "serif"],
  mono: ["ui-monospace", "monospace"],
};

/**
 * A seed font's stack: the self-hosted variable family first ("X Variable"), then the family
 * itself for a copy the person installed another way, then generic families: those of the font's
 * kind when Kolam knows it, else those of the kolam stack. A font with no variable package loads
 * static files under its own name, so its stack has no variable family. `lookup` finds the
 * package of a family outside the curated fonts.
 */
export function fontStack(name: string, kolamStack: string, lookup?: FontLookup): string {
  const font = fontPackage(name, lookup);
  const generic = font?.category
    ? categoryGenerics[font.category]
    : kolamStack
        .split(",")
        .map((entry) => entry.trim())
        .filter((entry) => genericFamilies.has(entry));
  const named = font && !font.variable ? [`"${name}"`] : [`"${name} Variable"`, `"${name}"`];
  return [...named, ...generic].join(", ");
}

/**
 * A stack with the Noto fallbacks `family` needs (one per Indian script it doesn't cover) placed
 * before its generic families, so Devanagari and Tamil letters draw in a font made for them.
 */
export function withIndicFallbacks(stack: string, family: string, lookup?: FontLookup): string {
  const names = indicFallbacksFor(family, lookup).map((fallback) => `"${fallback.stackName}"`);
  const entries = stack.split(",").map((entry) => entry.trim());
  const generic = entries.findIndex((entry) => genericFamilies.has(entry));
  const at = generic === -1 ? entries.length : generic;
  const missing = names.filter((name) => !entries.includes(name));
  return [...entries.slice(0, at), ...missing, ...entries.slice(at)].join(", ");
}

/** A heading or body font's stack, with the Noto fallbacks unless the seed turns them off. */
function textStack(
  family: string,
  seed: BuiltInTheme["seed"],
  tokens: Tokens,
  lookup?: FontLookup,
): string {
  const stack = fontStack(family, tokens.type.families.sans ?? "", lookup);
  return indicOn(seed) ? withIndicFallbacks(stack, family, lookup) : stack;
}

/** The theme definition for an id from `themes.builtIn`. */
export function builtInTheme(tokens: Tokens, id: string): BuiltInTheme {
  const theme = tokens.themes.builtIn.find((t) => t.id === id);
  if (!theme) throw new Error(`Unknown theme "${id}".`);
  return theme;
}

/**
 * Expands a built-in theme's seed by the theme rule: an accent ramp from the seed, a neutral
 * family, semantic tokens moved onto them, the primary and accent-foreground rules, and the
 * contrast gate. `kolam` reproduces the token file; `high-contrast` is the kolam light values with
 * the contrast set applied.
 */
export function generateTheme(tokens: Tokens, id: string): ThemeFile {
  return expandTheme(tokens, builtInTheme(tokens, id));
}

/** The neutral families a seed can name: Kolam's own stone, zinc, slate, or tinted with the accent. */
export const neutralFamilyNames = ["stone", ...Object.keys(neutralFamilies)] as const;

/**
 * A theme from a custom seed, by the same rule as the built-in themes, under its own id (such as
 * `local:custom`). Throws when the accent can't pass the contrast gate, naming the token.
 */
export function generateThemeFromSeed(
  tokens: Tokens,
  seed: BuiltInTheme["seed"],
  {
    id = "local:custom",
    name = "Custom",
    fonts,
  }: {
    id?: string;
    name?: string;
    /** Finds the packages of fonts outside the curated ones, such as Google Fonts families. */
    fonts?: FontLookup;
  } = {},
): ThemeFile {
  if (!/^#[0-9a-fA-F]{6}$/.test(seed.accent)) {
    throw new Error(`The accent must be a six-digit hex colour, such as #2F6FB0.`);
  }
  if (!(neutralFamilyNames as readonly string[]).includes(seed.neutral)) {
    throw new Error(`The neutral must be one of ${neutralFamilyNames.join(", ")}.`);
  }
  if (seed.primary !== "neutral" && seed.primary !== "accent") {
    throw new Error(`primary must be neutral or accent.`);
  }
  // A seed with a built-in theme's colours (such as one that only changes the fonts) keeps that
  // theme's colours and modes exactly.
  const same = tokens.themes.builtIn.find(
    (theme) =>
      theme.seed.accent.toUpperCase() === seed.accent.toUpperCase() &&
      theme.seed.neutral === seed.neutral &&
      theme.seed.primary === seed.primary,
  );
  if (same) {
    return { ...expandTheme(tokens, { ...same, seed }, fonts), id, name, tier: "free" };
  }
  return expandTheme(
    tokens,
    { id, name, tier: "free", modes: "light+dark", seed, description: "" },
    fonts,
  );
}

/** Expands a theme's seed by the theme rule (see generateTheme). */
function expandTheme(tokens: Tokens, theme: BuiltInTheme, lookup?: FontLookup): ThemeFile {
  const id = theme.id;
  const families = tokens.color.primitives.families;
  const stone = families.stone as Family;
  const vermilion = families.vermilion as Family;
  const modes = theme.modes as ThemeFile["modes"];
  const radiusRow =
    tokens.radius.settings[theme.seed.radius as keyof typeof tokens.radius.settings];
  const base = {
    id: theme.id,
    name: theme.name,
    tier: theme.tier,
    modes,
    seed: theme.seed,
    radius: typeof radiusRow === "object" ? { ...radiusRow } : {},
    fonts: {
      ...(theme.seed.font.heading
        ? { heading: textStack(theme.seed.font.heading, theme.seed, tokens, lookup) }
        : {}),
      sans: textStack(theme.seed.font.sans, theme.seed, tokens, lookup),
      mono: fontStack(theme.seed.font.mono, tokens.type.families.mono ?? "", lookup),
    },
  };
  const kolamValue = (token: ColorToken, mode: Mode): ThemeValue => {
    const ref = token.ref?.[mode] ?? (mode === "contrast" ? token.ref?.light : undefined);
    const value = token.value[mode] ?? (mode === "contrast" ? token.value.light : undefined);
    return ref ? { value: value as string, ref } : { value: value as string };
  };

  if (id === "kolam" || id === "high-contrast") {
    const out: ThemeFile["tokens"] = {};
    for (const token of tokens.color.tokens) {
      if (id === "high-contrast") {
        out[token.name] = { light: kolamValue(token, "contrast") };
        continue;
      }
      const entry: Partial<Record<Mode, ThemeValue>> = {
        light: kolamValue(token, "light"),
        dark: kolamValue(token, "dark"),
      };
      if (token.value.contrast !== undefined || token.ref?.contrast !== undefined) {
        entry.contrast = kolamValue(token, "contrast");
      }
      out[token.name] = entry;
    }
    return { ...base, families: {}, tokens: out };
  }

  const accent = accentRamp(theme.seed.accent, vermilion);
  const accentHue = hexToOklch(theme.seed.accent).h;
  const neutralRule = neutralFamilies[theme.seed.neutral];
  const neutral: Family | null =
    theme.seed.neutral === "stone"
      ? null
      : neutralRule === "accent-hue"
        ? tintedFamily(stone, accentHue, (step) => (Number(step) <= 250 ? 0.012 : 0.008))
        : neutralRule
          ? tintedFamily(stone, neutralRule.hue, neutralRule.chroma)
          : (() => {
              throw new Error(`Unknown neutral family "${theme.seed.neutral}".`);
            })();
  const neutralName = neutral ? "neutral" : "stone";
  const familyFor = (name: string): Family | undefined =>
    name === "accent" ? accent : name === "neutral" ? (neutral ?? undefined) : families[name];
  const at = (family: string, step: string): ThemeValue => {
    const hex = familyFor(family)?.[step];
    if (!hex) throw new Error(`Theme "${id}" has no ${family}.${step}.`);
    return { value: hex, ref: `${family}.${step}` };
  };

  const themeModes: Mode[] =
    modes === "light+dark" ? ["light", "dark"] : modes === "light" ? ["light"] : ["dark"];
  const out: ThemeFile["tokens"] = {};
  for (const token of tokens.color.tokens) {
    const entry: Partial<Record<Mode, ThemeValue>> = {};
    for (const mode of themeModes) {
      const kolam = kolamValue(token, mode);
      if (keepsKolamValues.test(token.name)) {
        entry[mode] = kolam;
        continue;
      }
      const [family, step] = (kolam.ref ?? "").split(".");
      if (family === "vermilion" && step) entry[mode] = at("accent", step);
      else if (family === "stone" && step) entry[mode] = at(neutralName, step);
      else if (!kolam.ref) {
        // A translucent colour made from a vermilion step follows the same accent step.
        const rgba = rgbaOf(kolam.value);
        const matched =
          rgba && Object.entries(vermilion).find(([, hex]) => hex === hexOf(rgba.rgb));
        entry[mode] =
          rgba && matched
            ? { value: rgbaFromHex(accent[matched[0]] as string, rgba.alpha) }
            : kolam;
      } else {
        entry[mode] = kolam;
      }
    }
    out[token.name] = entry;
  }

  // primary: "accent" moves primary onto the accent ramp.
  if (theme.seed.primary === "accent") {
    const set = (name: string, light: ThemeValue, dark: ThemeValue) => {
      const entry = out[name] ?? {};
      if (entry.light) entry.light = light;
      if (entry.dark) entry.dark = dark;
      out[name] = entry;
    };
    set("primary", at("accent", "900"), at("accent", "100"));
    set("primary-hover", at("accent", "800"), at("accent", "200"));
    set("primary-foreground", at(neutralName, "0"), at(neutralName, "900"));
  }

  // accent-foreground: whichever of neutral 0 and 900 reads better on accent; 0 when both reach 3:1.
  for (const mode of themeModes) {
    const accentValue = out.accent?.[mode]?.value;
    const foreground = out["accent-foreground"];
    if (!accentValue || !foreground) continue;
    const light = at(neutralName, "0");
    const dark = at(neutralName, "900");
    const onLight = contrastRatio(light.value, accentValue) ?? 0;
    const onDark = contrastRatio(dark.value, accentValue) ?? 0;
    foreground[mode] = onLight >= 3 && onDark >= 3 ? light : onLight >= onDark ? light : dark;
  }

  // Contrast gate: a failing value moves one step darker (light) or lighter (dark), up to 3 times.
  for (const token of tokens.color.tokens) {
    if (!token.check) continue;
    for (const mode of themeModes) {
      const min = token.check.min[mode];
      if (min === undefined) continue;
      const entry = out[token.name];
      for (let attempt = 0; ; attempt++) {
        const current = entry?.[mode];
        if (!current) break;
        const failing = token.check.grounds
          .map((ground) => {
            const groundValue = out[ground]?.[mode]?.value;
            const ratio = groundValue ? contrastRatio(current.value, groundValue) : null;
            return { ground, ratio };
          })
          .find((r) => r.ratio !== null && r.ratio < min);
        if (!failing) break;
        const [family, step] = (current.ref ?? "").split(".");
        const ramp = family ? familyFor(family) : undefined;
        if (
          attempt >= 3 ||
          !family ||
          !step ||
          !ramp ||
          !["accent", "neutral", "stone"].includes(family)
        ) {
          throw new Error(
            `Theme "${id}": ${token.name} is ${Math.floor((failing.ratio ?? 0) * 10) / 10}:1 on ${failing.ground} in ${mode}, below ${min}:1.`,
          );
        }
        const steps = stepsOf(ramp);
        const next = steps[steps.indexOf(step) + (mode === "dark" ? -1 : 1)];
        if (!next || !entry) {
          throw new Error(
            `Theme "${id}": ${token.name} can't move past ${family}.${step} in ${mode}.`,
          );
        }
        entry[mode] = at(family, next);
      }
    }
  }

  const added: Record<string, Family> = { accent };
  if (neutral) added.neutral = neutral;
  return { ...base, families: added, tokens: out };
}

/**
 * The token set as a theme sees it: its families added and every colour token's values and refs
 * replaced. A light-only theme answers dark mode with its light values (and the reverse), and only
 * a theme with a contrast set keeps one.
 */
export function themeTokens(tokens: Tokens, theme: ThemeFile): Tokens {
  const view = structuredClone(tokens);
  view.color.primitives.families = { ...view.color.primitives.families, ...theme.families };
  view.type.families = {
    ...view.type.families,
    sans: theme.fonts.sans,
    mono: theme.fonts.mono,
    // Without a heading font of its own, headings keep following the body font.
    ...(theme.fonts.heading ? { heading: theme.fonts.heading } : {}),
  };
  for (const token of view.color.tokens) {
    const entry = theme.tokens[token.name];
    if (!entry) continue;
    const light = entry.light ?? entry.dark;
    const dark = entry.dark ?? entry.light;
    if (!light || !dark) continue;
    token.value = { light: light.value, dark: dark.value };
    if (entry.contrast) token.value.contrast = entry.contrast.value;
    if (light.ref && dark.ref) {
      token.ref = { light: light.ref, dark: dark.ref };
      if (entry.contrast?.ref) token.ref.contrast = entry.contrast.ref;
    } else {
      delete token.ref;
    }
  }
  // Without a contrast set, the moded shadows, focus and opacity drop their contrast values too.
  const hasContrastSet = Object.values(theme.tokens).some((entry) => entry.contrast);
  if (!hasContrastSet) {
    for (const list of [view.shadow.tokens, view.focus.tokens, view.opacity.tokens]) {
      for (const token of list) {
        if (typeof token.value === "object") {
          const { contrast: _dropped, ...rest } = token.value;
          token.value = rest;
        }
      }
    }
  }
  return view;
}
