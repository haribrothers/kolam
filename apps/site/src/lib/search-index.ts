import { isPhaseFlagOn, type PhaseContext } from "@internal/config/flags";
import type { Index } from "fumadocs-core/search/server";
import { libraryPath } from "./motion-library.ts";
import { showsMotionPages } from "./motion-pages.ts";
import {
  blockItems,
  categoryLabel,
  componentItems,
  effectItems,
  isEffect,
  itemAliases,
  itemPageUrl,
  type RegistryItem,
} from "./registry-items.ts";
import type { SiteEnvironment } from "./release.ts";
import { type SearchDocument, type SearchEntry, searchGroupLabels } from "./search.ts";
import { type SiteSearchSources, siteSearchDocuments } from "./search-sources.ts";

/** A docs page as the search index sees it. */
export interface DocsPageInfo {
  url: string;
  title: string;
  /** The breadcrumb labels above its title, such as ["Docs", "Getting started"]. */
  breadcrumb: string[];
  /** Words the page itself is found by. */
  headings: string[];
  /** Its headings with their anchors (`#glass-in-detail`): each is a result of its own. */
  sections?: { title: string; hash: string }[];
}

/**
 * Where an item lives: its group and, when it has one, its category. A motion-library item names
 * its page and family ("Effects / Carousels").
 */
function itemPath(group: string, item: RegistryItem): string {
  if (isEffect(item)) {
    const { family, group: backgroundGroup } = item.meta ?? {};
    return libraryPath({
      family: String(family),
      ...(typeof backgroundGroup === "string" ? { group: backgroundGroup } : {}),
    });
  }
  const category = categoryLabel(item);
  return category ? `${group} / ${category}` : group;
}

/** A motion preset's page as the search index sees it. */
export interface PresetPageInfo {
  name: string;
  /** Its group, such as "Enter". */
  groupTitle: string;
}

/** The sections of a preset's page, which search reads as its headings. */
const presetHeadings = ["Playground", "Usage", "Reduced motion", "Timing", "Related presets"];

/**
 * Everything search can find: the site's pages, examples, icons and styling as `site` gives them,
 * components (from the registry this build serves), the motion library (presets, effects,
 * backgrounds and interactions) where its pages are built, blocks once phase 4 ships, and the docs pages this build publishes. Pro tags show once phase 6 ships.
 */
export function searchDocuments({
  docs,
  items,
  presets = [],
  site = {},
  phaseContext,
  environment = "production",
}: {
  docs: readonly DocsPageInfo[];
  items: readonly RegistryItem[];
  presets?: readonly PresetPageInfo[];
  /** Pages, examples, icons and styling, each only as far as this build publishes them. */
  site?: SiteSearchSources;
  phaseContext?: PhaseContext;
  environment?: SiteEnvironment;
}): SearchDocument[] {
  const showPro = isPhaseFlagOn("pricing", phaseContext);
  const showEffects = showsMotionPages(environment, phaseContext);
  const fromItem = (
    item: RegistryItem,
    group: "components" | "blocks" | "motion",
    url: string,
  ): SearchDocument => ({
    url,
    title: item.title,
    group,
    path: itemPath(searchGroupLabels[group], item),
    aliases: itemAliases(item),
    headings: [],
    ...(showPro && item.pro ? { pro: true } : {}),
  });
  return [
    ...siteSearchDocuments(site),
    ...componentItems(items)
      .filter((item) => !isEffect(item))
      .map((item) => fromItem(item, "components", itemPageUrl(item))),
    ...(showEffects ? [...componentItems(items).filter(isEffect), ...effectItems(items)] : []).map(
      (item) => fromItem(item, "motion", itemPageUrl(item)),
    ),
    ...(showEffects ? presets : []).map(
      (preset): SearchDocument => ({
        url: `/motion/${preset.name}`,
        title: preset.name,
        group: "motion",
        path: `Motion / ${preset.groupTitle}`,
        aliases: ["motion preset", "animation"],
        headings: presetHeadings,
      }),
    ),
    ...(isPhaseFlagOn("blocks", phaseContext)
      ? blockItems(items).map((item) => fromItem(item, "blocks", `/blocks/${item.name}`))
      : []),
    ...docs.flatMap((page): SearchDocument[] => {
      const path = page.breadcrumb.join(" / ");
      return [
        {
          url: page.url,
          title: page.title,
          group: "docs",
          path,
          aliases: [],
          headings: page.headings,
        },
        ...(page.sections ?? []).map(
          (section): SearchDocument => ({
            url: `${page.url}${section.hash}`,
            title: `${page.title} › ${section.title}`,
            indexTitle: section.title,
            group: "docs",
            path,
            aliases: [],
            headings: [],
          }),
        ),
      ];
    }),
  ];
}

/**
 * The Orama documents: titles, aliases as keywords and headings as content. The path stays out:
 * the dialog shows it from the entries, and the index would only grow with it.
 */
export function oramaIndexes(documents: readonly SearchDocument[]): Index[] {
  return documents.map((doc) => ({
    url: doc.url,
    title: doc.indexTitle ?? doc.title,
    keywords: doc.aliases.join(" "),
    content: doc.headings.join("\n"),
  }));
}

/** The search index may be this big, gzipped, as the browser downloads it. */
export const searchIndexBudget = 80 * 1024;

/**
 * How the index is built: results are ranked by relevance, never sorted by a field, so it keeps
 * no sort tables (a third of its size otherwise).
 */
export const searchIndexOptions = { sort: { enabled: false } } as const;

/** What the dialog shows for each result: everything but what only the index needs. */
export function searchEntries(documents: readonly SearchDocument[]): SearchEntry[] {
  return documents.map(
    ({ aliases: _, headings: __, indexTitle: ___, ...entry }): SearchEntry => entry,
  );
}
