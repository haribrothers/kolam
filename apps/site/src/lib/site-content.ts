import { isPhaseFlagOn } from "@internal/config/flags";
import { iconKeywords, iconNames, type KolamIconName } from "@kolamui/icons/data";
import { curatedFonts, fontPairings, tokens } from "@kolamui/tokens";
import { phaseContext, siteEnvironment } from "./build.ts";
import { chartSections } from "./chart-gallery.ts";
import { coverageUrl } from "./components/coverage.ts";
import { showsDataPages } from "./data-pages.ts";
import { readRegistryItems } from "./generated-data.ts";
import { showsIconPages } from "./icon-pages.ts";
import { showsLooksPage } from "./looks-page.ts";
import { showcaseLookIds } from "./looks-showcase.ts";
import { showsMotionPages } from "./motion-pages.ts";
import { nodeText } from "./node-text.ts";
import { breadcrumbFor, pagesInOrder } from "./page-tree.ts";
import { builtPresetPages } from "./preset-pages.ts";
import { type ScopeId, type SearchEntry, scopeIds } from "./search.ts";
import { type DocsPageInfo, searchDocuments } from "./search-index.ts";
import type {
  SearchExampleInfo,
  SearchFontInfo,
  SearchThemeInfo,
  SiteSearchSources,
} from "./search-sources.ts";
import { searchablePages } from "./site-nav.ts";
import { themesGallery } from "./site-pages.ts";
import { type DocsPage, source } from "./source.ts";
import { tablesGallery } from "./tables-gallery.ts";
import { themeSwatch } from "./themes.ts";
import { curatedTypeFont, showsTypePage } from "./type-page.ts";

/** The docs pages this build publishes, in sidebar order. */
export function docsPagesInOrder(): DocsPage[] {
  const ordered = pagesInOrder(source.getPageTree().children)
    .map((item) => source.getNodePage(item))
    .filter((page): page is DocsPage => page !== undefined);
  // Pages the sidebar doesn't list still count, after the listed ones.
  const listed = new Set(ordered.map((page) => page.url));
  return [...ordered, ...source.getPages().filter((page) => !listed.has(page.url))];
}

/** A docs page for search: found by its title, with each heading a result of its own. */
export function docsPageInfo(page: DocsPage): DocsPageInfo {
  return {
    url: page.url,
    title: page.data.title,
    breadcrumb: breadcrumbFor(source.getPageTree(), page.url).map((crumb) => crumb.label),
    headings: [],
    sections: page.data.toc
      .map((item) => ({ title: nodeText(item.title), hash: item.url }))
      .filter((section) => section.title && section.hash.startsWith("#")),
  };
}

/** The scopes this build can narrow search to: a kind it doesn't publish has none. */
function searchScopes(): ScopeId[] {
  const held: Partial<Record<ScopeId, boolean>> = {
    blocks: !isPhaseFlagOn("blocks", phaseContext),
    examples: !showsDataPages(siteEnvironment, phaseContext),
    motion: !showsMotionPages(siteEnvironment, phaseContext),
    icons: !showsIconPages(siteEnvironment, phaseContext),
    looks: !showsLooksPage(siteEnvironment, phaseContext),
    fonts: !showsTypePage(siteEnvironment, phaseContext),
  };
  return scopeIds.filter((scope) => !held[scope]);
}

export interface SearchDialogSetup {
  /** What the dialog suggests before anything is typed, after the recent results. */
  suggestions: SearchEntry[];
  /** The scopes search can be narrowed to in this build. */
  scopes: ScopeId[];
}

/**
 * What the dialog suggests before anything is typed (Installation, kolam.json and All components,
 * leaving out pages this build doesn't publish), and the scopes it offers.
 */
export function searchDialogProps(): SearchDialogSetup {
  const tree = source.getPageTree();
  const docsSuggestion = (slug: string): SearchEntry[] => {
    const page = source.getPage([slug]);
    if (!page) return [];
    const path = breadcrumbFor(tree, page.url)
      .map((crumb) => crumb.label)
      .join(" / ");
    return [{ url: page.url, title: page.data.title, group: "docs", path }];
  };
  return {
    suggestions: [
      ...docsSuggestion("installation"),
      ...docsSuggestion("kolam-json"),
      { url: "/docs/components", title: "All components", group: "components", path: "Components" },
    ],
    scopes: searchScopes(),
  };
}

/** The registry items of this build. */
export function registryItems() {
  return readRegistryItems();
}

/** The pages under /docs that an app route serves rather than a content file. */
const routePages: DocsPageInfo[] = [
  {
    url: coverageUrl,
    title: "shadcn/ui coverage",
    breadcrumb: ["Components"],
    headings: ["Component by component", "Only in Kolam"],
  },
];

const fontInfo = (font: (typeof curatedFonts)[number]): SearchFontInfo => {
  const type = curatedTypeFont(font);
  return {
    id: font.id,
    family: font.family,
    cssFamily: type.cssFamily,
    category: type.category,
    scripts: font.scripts,
    note: font.note,
  };
};

/** The pages, examples, icons and styling this build publishes, for search. */
async function siteSources(): Promise<SiteSearchSources> {
  const sources: SiteSearchSources = { pages: searchablePages(phaseContext, siteEnvironment) };
  const items = new Map((await readRegistryItems()).map((item) => [item.name, item]));
  if (showsDataPages(siteEnvironment, phaseContext)) {
    const examples: SearchExampleInfo[] = [];
    for (const group of tablesGallery.groups) {
      for (const example of group.examples) {
        const title = items.get(example.name)?.title;
        if (title) {
          examples.push({
            name: example.name,
            title,
            gallery: "tables",
            section: group.title,
            visual: "table",
          });
        }
      }
    }
    for (const section of chartSections) {
      for (const example of section.examples) {
        const title = items.get(example.name)?.title;
        if (title) {
          examples.push({
            name: example.name,
            title,
            gallery: "charts",
            section: section.title,
            visual: section.id,
          });
        }
      }
    }
    sources.examples = examples;
  }
  if (showsIconPages(siteEnvironment, phaseContext)) {
    sources.icons = iconNames.map((name) => ({
      name,
      keywords: iconKeywords[name as KolamIconName] ?? [],
    }));
  }
  const { themes, records } = await themesGallery();
  sources.themes = themes.flatMap((theme): SearchThemeInfo[] => {
    const swatch = themeSwatch(
      theme,
      records.find((record) => record.name === theme.id),
    );
    return swatch
      ? [{ id: theme.id, name: theme.name, description: theme.description, swatch }]
      : [];
  });
  if (showsLooksPage(siteEnvironment, phaseContext)) {
    sources.looks = showcaseLookIds.flatMap((id) => {
      const look = tokens.looks.items.find((item) => item.id === id);
      return look ? [{ id, name: look.name, summary: look.summary }] : [];
    });
  }
  if (showsTypePage(siteEnvironment, phaseContext)) {
    const fonts = curatedFonts.map(fontInfo);
    sources.fonts = fonts;
    sources.pairings = fontPairings.flatMap((pairing) => {
      const find = (id: string) => fonts.find((font) => font.id === id);
      const heading = find(pairing.heading);
      const body = find(pairing.body);
      const code = find(pairing.code);
      return heading && body && code
        ? [{ id: pairing.id, name: pairing.name, fonts: [heading, body, code] as const }]
        : [];
    });
  }
  return sources;
}

/** Every search document of this build. */
export async function buildSearchDocuments() {
  return searchDocuments({
    docs: [...docsPagesInOrder().map(docsPageInfo), ...routePages],
    items: await registryItems(),
    presets: builtPresetPages(),
    site: await siteSources(),
    phaseContext,
    environment: siteEnvironment,
  });
}
