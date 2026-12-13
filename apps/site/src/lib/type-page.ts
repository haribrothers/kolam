import type { PhaseContext } from "@internal/config/flags";
import type { CuratedFont, FontPairing, Typography } from "@kolamui/tokens";
import { type GoogleFamily, googlePackage } from "./google-fonts.ts";
import { isSectionShown } from "./motion-pages.ts";
import type { SiteEnvironment } from "./release.ts";

/** Where the Type page lives. */
export const typePageUrl = "/type";

/** The typography docs page. */
export const typeDocsUrl = "/docs/typography";

/**
 * Whether a build serves the Type page and links to it from the header: with Looks, always on
 * staging and on production once phase 3 ships.
 */
export function showsTypePage(environment: SiteEnvironment, context?: PhaseContext): boolean {
  return isSectionShown("motion", environment, context);
}

/** The three font roles a theme sets. */
export const roles = ["heading", "body", "code"] as const;
export type Role = (typeof roles)[number];

export const roleNames: Record<Role, string> = { heading: "Heading", body: "Body", code: "Code" };

/** The CSS variable each role writes. */
export const roleVariables: Record<Role, string> = {
  heading: "--font-heading",
  body: "--font-sans",
  code: "--font-mono",
};

/** A font the page can show: one of the curated fonts, or a family picked from Google Fonts. */
export interface TypeFont {
  /** The Fontsource id, the name the commands take. */
  id: string;
  family: string;
  /** Sans, Serif, Mono, Display or Handwriting. */
  category: string;
  scripts: readonly string[];
  variable: boolean;
  weights?: readonly number[];
  /** The npm package that self-hosts it. */
  package: string;
  /** The family name its @font-face rules use. */
  cssFamily: string;
  source: "curated" | "google";
  headingOnly?: boolean;
  indic?: boolean;
  note?: string;
}

const categoryNames = { sans: "Sans", serif: "Serif", mono: "Mono" } as const;

/** A curated font as the page shows it. */
export function curatedTypeFont(font: CuratedFont): TypeFont {
  return {
    id: font.id,
    family: font.family,
    category: categoryNames[font.category],
    scripts: font.scripts,
    variable: font.variable,
    ...(font.weights ? { weights: font.weights } : {}),
    package: `${font.variable ? "@fontsource-variable" : "@fontsource"}/${font.id}`,
    cssFamily: font.variable ? `${font.family} Variable` : font.family,
    source: "curated",
    ...(font.headingOnly ? { headingOnly: true } : {}),
    ...(font.indic ? { indic: true } : {}),
    note: font.note,
  };
}

/** A Google family picked in browse mode, or undefined when Fontsource has no package for it. */
export function googleTypeFont(family: GoogleFamily): TypeFont | undefined {
  const name = googlePackage(family);
  if (!name || !family.fontsource) return undefined;
  return {
    id: family.fontsource,
    family: family.family,
    category: family.category,
    scripts: family.scripts,
    variable: family.variable ?? false,
    package: name,
    cssFamily: family.family,
    source: "google",
  };
}

/** Whether a font suits a role: code takes monospace fonts; a display face is a heading only. */
export function suitsRole(font: TypeFont, role: Role): boolean {
  if (role === "code") return font.category === "Mono";
  if (font.category === "Mono") return false;
  return role === "heading" || !font.headingOnly;
}

/** The role a font is made for: code for a monospace, heading for a serif or display face, else body. */
export function naturalRole(font: TypeFont): Role {
  if (font.category === "Mono") return "code";
  if (font.category === "Serif" || font.headingOnly) return "heading";
  return "body";
}

/** The fonts a role's picker lists. */
export function fontsForRole(fonts: readonly TypeFont[], role: Role): TypeFont[] {
  return fonts.filter((font) => suitsRole(font, role));
}

/** What a picker says under a font: its scripts and "Variable", its weights, or where it came from. */
export function fontMeta(font: TypeFont): string {
  const scripts = font.scripts.filter((script) => script !== "Cyrillic" && script !== "Greek");
  const extra = font.scripts.length - scripts.length;
  const shown = `${scripts.join(", ")}${extra > 0 ? ` +${extra}` : ""}`;
  return `${shown} · ${fontWeights(font)}`;
}

/** "Variable", "4 weights", or "picked from Google Fonts". */
export function fontWeights(font: TypeFont): string {
  if (font.source === "google") return "picked from Google Fonts";
  if (font.variable) return "Variable";
  const count = font.weights?.length ?? 1;
  return `${count} weight${count === 1 ? "" : "s"}`;
}

/** The fonts picked for the three roles. */
export type Picks = Record<Role, TypeFont>;

/** The ids of a pairing's fonts, heading first: `fraunces/inter/jetbrains-mono`. */
export const pickIds = (picks: Picks): string => roles.map((role) => picks[role].id).join("/");

/** The named pairing the picks make, if they make one. */
export function namedPairing(
  picks: Picks,
  pairings: readonly FontPairing[],
): FontPairing | undefined {
  return pairings.find(
    (pairing) =>
      pairing.heading === picks.heading.id &&
      pairing.body === picks.body.id &&
      pairing.code === picks.code.id &&
      roles.every((role) => picks[role].source === "curated"),
  );
}

/** The picks of a named pairing, from the curated fonts. */
export function pairingPicks(pairing: FontPairing, fonts: readonly TypeFont[]): Picks | undefined {
  const find = (id: string) => fonts.find((font) => font.id === id && font.source === "curated");
  const heading = find(pairing.heading);
  const body = find(pairing.body);
  const code = find(pairing.code);
  return heading && body && code ? { heading, body, code } : undefined;
}

/** The commands that apply the picks, in a project and in a new one. */
export function applyCommands(picks: Picks): { themeSet: string; init: string } {
  const ids = pickIds(picks);
  return {
    themeSet: `npx kolamui theme set font=${ids}`,
    init: `npx kolamui init --font ${ids}`,
  };
}

/** The packages the commands install, each once, heading first. */
export const pickPackages = (picks: Picks): string[] => [
  ...new Set(roles.map((role) => picks[role].package)),
];

/** "A, B and C". */
export function listing(items: readonly string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

/** The sample text the preview shows. */
export const samples = ["en", "hi", "ta"] as const;
export type Sample = (typeof samples)[number];
export const sampleNames: Record<Sample, string> = { en: "English", hi: "हिन्दी", ta: "தமிழ்" };

/** The script each sample is written in. */
export const sampleScripts: Record<Sample, string> = {
  en: "Latin",
  hi: "Devanagari",
  ta: "Tamil",
};

export const modes = ["light", "dark"] as const;
export type Mode = (typeof modes)[number];

/** Which roles are locked against Shuffle. */
export type Locks = Record<Role, boolean>;

/**
 * New picks for the unlocked roles, each a font that suits its role and differs from the one it
 * replaces; locked roles stay. Hindi and Tamil samples shuffle among fonts that cover their script.
 * With nothing locked, half the shuffles land on a named pairing.
 */
export function shufflePicks(
  picks: Picks,
  locks: Locks,
  fonts: readonly TypeFont[],
  pairings: readonly FontPairing[],
  sample: Sample,
  random: () => number = Math.random,
): Picks {
  const script = sampleScripts[sample];
  const covers = (font: TypeFont, role: Role) =>
    role === "code" || (sample === "en" ? !font.indic : font.scripts.includes(script));
  const pick = <T>(items: readonly T[]): T | undefined =>
    items[Math.floor(random() * items.length) % Math.max(items.length, 1)];
  const curated = fonts.filter((font) => font.source === "curated");
  if (roles.every((role) => !locks[role]) && random() < 0.5) {
    const current = namedPairing(picks, pairings);
    const options = pairings
      .filter((pairing) => pairing.id !== current?.id)
      .map((pairing) => pairingPicks(pairing, curated))
      .filter(
        (option): option is Picks =>
          option !== undefined &&
          roles.every((role) => covers(option[role], role) && option[role] !== picks[role]),
      );
    const chosen = pick(options);
    if (chosen) return chosen;
  }
  const next = { ...picks };
  for (const role of roles) {
    if (locks[role]) continue;
    const options = curated.filter(
      (font) => suitsRole(font, role) && covers(font, role) && font.id !== picks[role].id,
    );
    next[role] = pick(options) ?? picks[role];
  }
  return next;
}

/** The notice after a shuffle: what it picked, the pairing that makes, and what stayed locked. */
export function shuffleNotice(picks: Picks, locks: Locks, pairing?: FontPairing): string {
  const families = listing(roles.map((role) => picks[role].family));
  const named = pairing ? `: that's the ${pairing.name} pairing` : "";
  const locked = roles.filter((role) => locks[role]).map((role) => roleNames[role]);
  const lockNote =
    locked.length === 0
      ? ""
      : ` ${listing(locked.map((name, index) => (index === 0 ? name : name.toLowerCase())))} ${
          locked.length === 1 ? "was" : "were"
        } locked.`;
  return `Shuffled to ${families}${named}.${lockNote}`;
}

/** What the address records: the fonts, the named pairing, the sample and the mode. */
export interface TypeSettings {
  picks: Picks;
  sample: Sample;
  mode: Mode;
}

/** The settings an address asks for, and the font ids it named that the page doesn't know. */
export function readTypeQuery(
  search: string | URLSearchParams,
  fonts: readonly TypeFont[],
  pairings: readonly FontPairing[],
): TypeSettings & { unknown: string[] } {
  const params = typeof search === "string" ? new URLSearchParams(search) : search;
  const curated = fonts.filter((font) => font.source === "curated");
  const [first] = pairings;
  const fallback = first ? pairingPicks(first, curated) : undefined;
  if (!fallback) throw new Error("The Type page needs the Kolam pairing.");
  const sampleValue = params.get("sample");
  const modeValue = params.get("mode");
  const settings = {
    picks: fallback,
    sample: (samples as readonly string[]).includes(sampleValue ?? "")
      ? (sampleValue as Sample)
      : "en",
    mode: (modes as readonly string[]).includes(modeValue ?? "") ? (modeValue as Mode) : "light",
    unknown: [] as string[],
  };
  const font = params.get("font");
  const pairingId = params.get("pairing");
  if (font && !font.includes("/")) {
    // One font goes into its natural role, over Kolam's pairing.
    const match = curated.find((item) => item.id === font);
    if (!match) return { ...settings, unknown: [font] };
    return { ...settings, picks: { ...fallback, [naturalRole(match)]: match } };
  }
  if (font) {
    const ids = font.split("/");
    const found = roles.map((role, index) => {
      const id = ids[index];
      const match = curated.find((item) => item.id === id);
      return match && suitsRole(match, role) ? match : undefined;
    });
    const [heading, body, code] = found;
    if (ids.length === 3 && heading && body && code) {
      return { ...settings, picks: { heading, body, code } };
    }
    return {
      ...settings,
      unknown: ids.filter((id, index) => !found[index] && id).slice(0, 3),
    };
  }
  if (pairingId) {
    const pairing = pairings.find((item) => item.id === pairingId);
    const picks = pairing ? pairingPicks(pairing, curated) : undefined;
    return picks ? { ...settings, picks } : { ...settings, unknown: [pairingId] };
  }
  return settings;
}

/**
 * The address query for some settings, with `?` when it has anything. A named pairing records
 * `pairing`, any other pick records `font`; Kolam's pairing, English and Light are left out.
 * Query keys the page doesn't own are kept, in front.
 */
export function writeTypeQuery(
  settings: TypeSettings,
  pairings: readonly FontPairing[],
  current: string | URLSearchParams = "",
): string {
  const params = new URLSearchParams(current);
  for (const key of ["font", "pairing", "sample", "mode"]) params.delete(key);
  const pairing = namedPairing(settings.picks, pairings);
  if (!pairing) params.set("font", pickIds(settings.picks));
  else if (pairing.id !== pairings[0]?.id) params.set("pairing", pairing.id);
  if (settings.sample !== "en") params.set("sample", settings.sample);
  if (settings.mode !== "light") params.set("mode", settings.mode);
  const query = params.toString().replaceAll("%2F", "/");
  return query ? `?${query}` : "";
}

/** One row of the Type scale panel. */
export interface ScaleRow {
  name: string;
  fontSize: string;
  lineHeight: number | string;
  fontWeight: number;
  letterSpacing?: string;
  role: Role;
}

/**
 * The type tokens from `.display-xl` to `.code`, each with the role whose font it uses: display
 * and heading styles take the heading font, code the code font, the rest the body font.
 */
export function scaleRows(type: Typography): ScaleRow[] {
  const rows: ScaleRow[] = [];
  for (const group of type.groups) {
    const role: Role =
      group.family === "mono"
        ? "code"
        : group.family === "heading" || group.name === "Display" || group.name === "Headings"
          ? "heading"
          : "body";
    for (const style of group.styles) {
      rows.push({
        name: style.name,
        fontSize: style.fontSize,
        lineHeight: style.lineHeight,
        fontWeight: style.fontWeight,
        ...(style.letterSpacing ? { letterSpacing: style.letterSpacing } : {}),
        role,
      });
      if (style.name === "code") return rows;
    }
  }
  return rows;
}

/** A row's size and line height as the panel prints it: "60 / 1.04". */
export const scaleSize = (row: ScaleRow): string =>
  `${Number.parseFloat(row.fontSize)} / ${
    typeof row.lineHeight === "string" ? Number.parseFloat(row.lineHeight) : row.lineHeight
  }`;

/**
 * A row's line height for Devanagari and Tamil text: at least 1.4, so headings neither clip nor
 * break their joins.
 */
export function indicLineHeight(row: Pick<ScaleRow, "fontSize" | "lineHeight">): number {
  const size = Number.parseFloat(row.fontSize);
  const ratio =
    typeof row.lineHeight === "number" ? row.lineHeight : Number.parseFloat(row.lineHeight) / size;
  return Math.max(1.4, Math.round(ratio * 1000) / 1000);
}

/** The Noto font that steps in for a script a body font doesn't cover. */
export const notoFallbacks: Record<string, TypeFont["id"]> = {
  Devanagari: "noto-sans-devanagari",
  Tamil: "noto-sans-tamil",
};

/** The font that renders a script in the body role: the body font itself, or its Noto fallback. */
export function scriptFont(
  body: TypeFont,
  script: string,
  fonts: readonly TypeFont[],
): { family: string; fallback: boolean } {
  if (script === "Latin" || body.scripts.includes(script)) {
    return { family: body.family, fallback: false };
  }
  const noto = fonts.find((font) => font.id === notoFallbacks[script]);
  return { family: noto?.family ?? `Noto Sans ${script}`, fallback: true };
}

/** A role's CSS font stack on the stage: the font, the Indian-script fallbacks, then the system's. */
export function fontStack(font: TypeFont, role: Role): string {
  if (role === "code") return `"${font.cssFamily}", ui-monospace, monospace`;
  const generic = font.category === "Serif" ? "serif" : "sans-serif";
  return `"${font.cssFamily}", "Noto Sans Devanagari Variable", "Noto Sans Tamil Variable", system-ui, ${generic}`;
}
