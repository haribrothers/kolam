import type { SearchDocument } from "./search.ts";

/**
 * The search entries beyond components, blocks and docs: the site's pages, the table and chart
 * examples, the Kolam icons, and the themes, looks, fonts and pairings. Each opens its page, with
 * the item applied where the page takes it from the address.
 */

/** A page the header reaches. */
export interface SearchPageInfo {
  label: string;
  href: string;
  /** The Kolam icon the header menu draws beside it. */
  icon: string;
  /** The header menu it sits in. */
  menu?: string;
  description?: string;
}

/** A card of the Tables or Charts gallery. */
export interface SearchExampleInfo {
  name: string;
  title: string;
  gallery: "tables" | "charts";
  /** Its group on the page: "Filtering", "Area". */
  section: string;
  /** Its picture: the chart type ("area", "bar", "line", "donut", "radar", "radial", "kpi") or "table". */
  visual: string;
}

export interface SearchIconInfo {
  name: string;
  keywords: readonly string[];
}

export interface SearchThemeInfo {
  id: string;
  name: string;
  description: string;
  /** Light ground, dark ground, accent. */
  swatch: readonly [string, string, string];
}

export interface SearchLookInfo {
  id: string;
  name: string;
  summary: string;
}

export interface SearchFontInfo {
  id: string;
  family: string;
  /** The family name its @font-face rules use. */
  cssFamily: string;
  /** "Sans", "Serif" or "Mono". */
  category: string;
  scripts: readonly string[];
  note: string;
}

export interface SearchPairingInfo {
  id: string;
  name: string;
  /** Heading, body and code fonts, in that order. */
  fonts: readonly [SearchFontInfo, SearchFontInfo, SearchFontInfo];
}

export interface SiteSearchSources {
  pages?: readonly SearchPageInfo[];
  examples?: readonly SearchExampleInfo[];
  icons?: readonly SearchIconInfo[];
  themes?: readonly SearchThemeInfo[];
  looks?: readonly SearchLookInfo[];
  fonts?: readonly SearchFontInfo[];
  pairings?: readonly SearchPairingInfo[];
}

/** The words each page is also known by. */
const pageAliases: Readonly<Record<string, readonly string[]>> = {
  "/data/tables": ["data table", "grid", "rows"],
  "/data/charts": ["graphs", "dashboard"],
  "/motion": ["animation", "presets"],
  "/effects": ["animation"],
  "/backgrounds": ["hero", "patterns"],
  "/interactions": ["hover", "press", "loading"],
  "/themes": ["colours", "colors", "palette"],
  "/looks": ["styles", "surfaces"],
  "/type": ["fonts", "typography"],
  "/icons": ["icon packs"],
  "/illustrations": ["empty states", "pictures"],
  "/avatars": ["profile pictures"],
  "/blocks": ["sections"],
  "/templates": ["starters", "apps"],
  "/studio": ["theme editor"],
  "/pricing": ["plans", "pro"],
};

const exampleKeywords = { tables: ["data table", "table"], charts: ["chart"] } as const;
const galleryLabels = { tables: "Tables", charts: "Charts" } as const;
const galleryUrls = { tables: "/data/tables", charts: "/data/charts" } as const;

/** Every search document of the site-wide kinds a build publishes. */
export function siteSearchDocuments(sources: SiteSearchSources): SearchDocument[] {
  const pages = (sources.pages ?? []).map((page): SearchDocument => {
    const aka = [...(pageAliases[page.href] ?? [])];
    return {
      url: page.href,
      title: page.label,
      group: "pages",
      path: page.menu ? `Pages / ${page.menu}` : "Pages",
      visual: page.icon,
      aka,
      aliases: aka,
      headings: [],
    };
  });
  const examples = (sources.examples ?? []).map(
    (example): SearchDocument => ({
      url: `${galleryUrls[example.gallery]}#${example.name}`,
      title: example.title,
      group: "examples",
      path: `${galleryLabels[example.gallery]} / ${example.section}`,
      visual: example.visual,
      aliases: [example.section, ...exampleKeywords[example.gallery]],
      headings: [],
    }),
  );
  const icons = (sources.icons ?? []).map(
    (icon): SearchDocument => ({
      url: `/icons?icon=${icon.name}`,
      title: icon.name,
      group: "icons",
      path:
        icon.keywords.length > 0
          ? `Icons / Kolam · also ${icon.keywords.slice(0, 3).join(", ")}`
          : "Icons / Kolam",
      visual: icon.name,
      aliases: [...icon.keywords],
      headings: [],
    }),
  );
  const themes = (sources.themes ?? []).map(
    (theme): SearchDocument => ({
      url: `/themes?theme=${theme.id}`,
      title: theme.name,
      group: "styling",
      kind: "theme",
      path: theme.description ? `Themes · ${theme.description}` : "Themes",
      visual: theme.id,
      swatch: theme.swatch,
      aliases: ["theme"],
      headings: [],
    }),
  );
  const looks = (sources.looks ?? []).map(
    (look): SearchDocument => ({
      url: `/looks?look=${look.id}`,
      title: look.name,
      group: "styling",
      kind: "look",
      path: `Looks · ${look.summary}`,
      visual: look.id,
      aliases: ["look"],
      headings: [],
    }),
  );
  const fonts = (sources.fonts ?? []).map(
    (font): SearchDocument => ({
      url: `/type?font=${font.id}`,
      title: font.family,
      group: "styling",
      kind: "font",
      path: `Fonts / ${font.category} · ${font.scripts.join(", ")}`,
      visual: font.id,
      family: font.cssFamily,
      aliases: ["font", font.category],
      headings: [],
    }),
  );
  const pairings = (sources.pairings ?? []).map((pairing): SearchDocument => {
    const [heading] = pairing.fonts;
    const families = pairing.fonts.map((font) => font.family);
    return {
      url: `/type?pairing=${pairing.id}`,
      title: pairing.name,
      group: "styling",
      kind: "pairing",
      path: `Pairings · ${families.join(", ")}`,
      visual: heading.id,
      family: heading.cssFamily,
      aliases: ["pairing", ...families],
      headings: [],
    };
  });
  return [...pages, ...examples, ...icons, ...themes, ...looks, ...fonts, ...pairings];
}
