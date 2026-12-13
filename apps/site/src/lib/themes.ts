import { isPhaseFlagOn, type PhaseContext } from "@internal/config/flags";
import type { RegistryItem } from "./registry-items.ts";
import type { SiteEnvironment } from "./release.ts";
import { studioPath } from "./site-nav.ts";

/**
 * The themes gallery: the themes of the registry this build serves, as cards with a preview, the
 * modes, a description and the command that adds the theme.
 */

export type ThemeModes = "light+dark" | "light" | "dark";

/** A free theme of the served registry (`/r/themes/<id>.json`), with what the gallery needs. */
export interface ThemeRecord {
  name: string;
  title: string;
  summary?: string;
  status: RegistryItem["status"];
  modes: ThemeModes;
  /** Every colour token's value per mode, without the leading `--`. */
  tokens: { light?: Record<string, string>; dark?: Record<string, string> };
}

/** What a card shows at its top. */
export type ThemePreview =
  /** A live sample drawn with the theme's own tokens. */
  | { kind: "live" }
  /** A picture made ahead of time and four colours: all the browser gets of a paid theme. */
  | { kind: "image"; thumbnail: string; swatches: string[] };

export interface GalleryTheme {
  /** The registry id, used in the command: Neel's is `indigo`. */
  id: string;
  name: string;
  description: string;
  modes: ThemeModes;
  /** A paid theme, listed once pricing is public. */
  pro: boolean;
  /** A marketplace theme. */
  community: boolean;
  /** Still a preview: the card carries the Preview badge. */
  preview: boolean;
  sample: ThemePreview;
}

export interface GalleryOptions {
  /** The free themes the registry serves. */
  themes: readonly ThemeRecord[];
  /** The registry index, for theme entries that carry only a picture and swatches. */
  index?: readonly RegistryItem[];
  /** One-line descriptions by theme id, for themes whose item has none of its own. */
  descriptions?: Readonly<Record<string, string>>;
  environment: SiteEnvironment;
  phaseContext?: PhaseContext;
}

const isModes = (value: unknown): value is ThemeModes =>
  value === "light+dark" || value === "light" || value === "dark";

/** The picture and swatches of an index entry, when it has both. */
function imagePreview(meta: RegistryItem["meta"]): ThemePreview | undefined {
  const thumbnail = meta?.thumbnail;
  const swatches = meta?.swatches;
  if (typeof thumbnail !== "string" || !Array.isArray(swatches)) return undefined;
  const colours = swatches.filter((value): value is string => typeof value === "string");
  return colours.length > 0
    ? { kind: "image", thumbnail, swatches: colours.slice(0, 4) }
    : undefined;
}

/** Internal work never reaches production; deprecated themes leave the gallery everywhere. */
function isListed(status: RegistryItem["status"], environment: SiteEnvironment): boolean {
  if (status === "deprecated") return false;
  return status !== "internal" || environment === "staging";
}

/**
 * The gallery's cards in order: the free themes as the registry lists them, then paid and
 * marketplace themes, with High contrast last. Paid themes stay out until pricing is public and
 * marketplace themes until the marketplace is.
 */
export function galleryThemes(options: GalleryOptions): GalleryTheme[] {
  const { environment, phaseContext, descriptions = {} } = options;
  const free: GalleryTheme[] = options.themes
    .filter((theme) => isListed(theme.status, environment))
    .map((theme) => ({
      id: theme.name,
      name: theme.title,
      description: descriptions[theme.name] ?? theme.summary ?? "",
      modes: theme.modes,
      pro: false,
      community: false,
      preview: theme.status === "preview",
      sample: { kind: "live" },
    }));

  const known = new Set(free.map((theme) => theme.id));
  const showPro = isPhaseFlagOn("pricing", phaseContext);
  const showCommunity = isPhaseFlagOn("marketplace", phaseContext);
  const pictured: GalleryTheme[] = (options.index ?? []).flatMap((item) => {
    if (item.kind !== "theme" || known.has(item.name)) return [];
    if (!isListed(item.status, environment)) return [];
    const sample = imagePreview(item.meta);
    if (!sample) return [];
    const pro = item.pro === true;
    const community = item.meta?.community === true;
    if ((pro && !showPro) || (community && !showCommunity)) return [];
    return [
      {
        id: item.name,
        name: item.title,
        description: item.summary ?? "",
        modes: isModes(item.meta?.modes) ? item.meta.modes : "light+dark",
        pro,
        community,
        preview: item.status === "preview",
        sample,
      },
    ];
  });

  const last = free.filter((theme) => theme.id === "high-contrast");
  return [...free.filter((theme) => theme.id !== "high-contrast"), ...pictured, ...last];
}

export const themeChipIds = ["all", "free", "pro", "dark", "community"] as const;
export type ThemeChipId = (typeof themeChipIds)[number];

export interface ThemeChip {
  id: ThemeChipId;
  label: string;
}

const chipLabels: Record<ThemeChipId, string> = {
  all: "All",
  free: "Free",
  pro: "Pro",
  dark: "Dark",
  community: "Community",
};

export function filterThemes(themes: readonly GalleryTheme[], chip: ThemeChipId): GalleryTheme[] {
  switch (chip) {
    case "all":
      return [...themes];
    case "free":
      return themes.filter((theme) => !theme.pro && !theme.community);
    case "pro":
      return themes.filter((theme) => theme.pro);
    case "dark":
      return themes.filter((theme) => theme.modes === "dark");
    case "community":
      return themes.filter((theme) => theme.community);
  }
}

/**
 * "All" and every chip that would list a theme. Free and Pro wait for pricing (until then every
 * theme is free, so "Free" would only repeat "All" and hint at a paid tier) and Community for the
 * marketplace, whatever the registry holds.
 */
export function themeChips(
  themes: readonly GalleryTheme[],
  phaseContext?: PhaseContext,
): ThemeChip[] {
  return themeChipIds
    .filter((id) => {
      if (id === "all") return true;
      if ((id === "free" || id === "pro") && !isPhaseFlagOn("pricing", phaseContext)) return false;
      if (id === "community" && !isPhaseFlagOn("marketplace", phaseContext)) return false;
      return filterThemes(themes, id).length > 0;
    })
    .map((id) => ({ id, label: chipLabels[id] }));
}

/** "Light + dark", "Dark only" or "Light only". */
export function modesLabel(modes: ThemeModes): string {
  if (modes === "dark") return "Dark only";
  if (modes === "light") return "Light only";
  return "Light + dark";
}

/** The command a card shows and copies, by registry id. */
export function themeCommand(id: string): string {
  return `npx kolamui theme add ${id}`;
}

/** The alt text of a pre-rendered preview. */
export function previewAlt(name: string): string {
  return `${name} theme preview`;
}

/** Whether the Studio buttons show: "Create a theme in Studio" and each card's "Open in Studio". */
export function showsStudioActions(phaseContext?: PhaseContext): boolean {
  return isPhaseFlagOn("studio", phaseContext);
}

/** Studio opened with a theme, or with a new one. */
export function studioThemeUrl(id?: string): string {
  return `${studioPath}?theme=${encodeURIComponent(id ?? "new")}`;
}

/**
 * A theme's picture in search: its light ground, its dark ground and its accent. A one-mode theme
 * uses its one ground twice; a pictured theme uses its first three swatches.
 */
export function themeSwatch(
  theme: GalleryTheme,
  record?: ThemeRecord,
): readonly [string, string, string] | undefined {
  if (theme.sample.kind === "image") {
    const [ground, text, primary, accent] = theme.sample.swatches;
    const pick = accent ?? primary ?? text;
    return ground && text && pick ? [ground, text, pick] : undefined;
  }
  const light = record?.tokens.light ?? record?.tokens.dark;
  const dark = record?.tokens.dark ?? record?.tokens.light;
  const accent = light?.accent ?? light?.primary;
  const lightGround = light?.background;
  const darkGround = dark?.background;
  return lightGround && darkGround && accent ? [lightGround, darkGround, accent] : undefined;
}

/** The theme id `?theme=` asks for, or undefined when it names no listed theme. */
export function themeFromQuery(
  search: string,
  themes: readonly Pick<GalleryTheme, "id">[],
): { id?: string; unknown?: string } {
  const asked = new URLSearchParams(search).get("theme");
  if (!asked) return {};
  return themes.some((theme) => theme.id === asked) ? { id: asked } : { unknown: asked };
}

/** The attribute a card's sample carries; the theme's values are scoped to it. */
export const sampleAttribute = "data-theme-sample";

const declarations = (values: Record<string, string>): string =>
  Object.entries(values)
    // Token names and values come from the registry; anything that could leave the rule is dropped.
    .filter(([name, value]) => /^[\w-]+$/.test(name) && !/[;{}<>]/.test(value))
    .map(([name, value]) => `--${name}:${value};`)
    .join("");

/**
 * The CSS that draws each free theme's sample in its own colours: light values on the sample,
 * dark values when the page is dark. A light-only theme never changes and a dark-only theme is
 * always dark.
 */
export function themeSamplesCss(themes: readonly ThemeRecord[]): string {
  const rules: string[] = [];
  for (const theme of themes) {
    if (!/^[\w-]+$/.test(theme.name)) continue;
    const sample = `[${sampleAttribute}="${theme.name}"]`;
    const light = theme.tokens.light ?? theme.tokens.dark ?? {};
    const dark = theme.tokens.dark ?? {};
    if (theme.modes === "dark") {
      rules.push(`${sample}{color-scheme:dark;${declarations(dark)}}`);
      continue;
    }
    rules.push(`${sample}{color-scheme:light;${declarations(light)}}`);
    if (theme.modes === "light") continue;
    const darkRule = `{color-scheme:dark;${declarations(dark)}}`;
    rules.push(`[data-mode="dark"] ${sample}${darkRule}`);
    rules.push(
      `@media (prefers-color-scheme:dark){:root:not([data-mode="light"]) ${sample}${darkRule}}`,
    );
  }
  return rules.join("\n");
}
