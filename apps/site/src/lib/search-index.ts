import { isPhaseFlagOn, type PhaseContext } from "@internal/config/flags";
import type { Index } from "fumadocs-core/search/server";
import { effectFamilyLabel } from "./effects-gallery.ts";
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

/** A docs page as the search index sees it. */
export interface DocsPageInfo {
  url: string;
  title: string;
  /** The breadcrumb labels above its title, such as ["Docs", "Getting started"]. */
  breadcrumb: string[];
  headings: string[];
}

/** Where an item lives: its group and, when it has one, its category; an effect, its family. */
function itemPath(group: string, item: RegistryItem): string {
  if (isEffect(item)) return `Effects / ${effectFamilyLabel(String(item.meta?.family))}`;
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
 * Everything search can find: components and effects (from the registry this build serves; effects
 * only where their pages are built), the motion presets where their pages are built, blocks once
 * phase 4 ships, and the docs pages this build publishes. Pro tags show once phase 6 ships.
 */
export function searchDocuments({
  docs,
  items,
  presets = [],
  phaseContext,
  environment = "production",
}: {
  docs: readonly DocsPageInfo[];
  items: readonly RegistryItem[];
  presets?: readonly PresetPageInfo[];
  phaseContext?: PhaseContext;
  environment?: SiteEnvironment;
}): SearchDocument[] {
  const showPro = isPhaseFlagOn("pricing", phaseContext);
  const showEffects = showsMotionPages(environment, phaseContext);
  const fromItem = (
    item: RegistryItem,
    group: "components" | "blocks",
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
    ...componentItems(items)
      .filter((item) => showEffects || !isEffect(item))
      .map((item) => fromItem(item, "components", itemPageUrl(item))),
    ...(showEffects ? effectItems(items) : []).map((item) =>
      fromItem(item, "components", itemPageUrl(item)),
    ),
    ...(showEffects ? presets : []).map(
      (preset): SearchDocument => ({
        url: `/motion/${preset.name}`,
        title: preset.name,
        group: "components",
        path: `Motion / ${preset.groupTitle}`,
        aliases: ["motion preset", "animation"],
        headings: presetHeadings,
      }),
    ),
    ...(isPhaseFlagOn("blocks", phaseContext)
      ? blockItems(items).map((item) => fromItem(item, "blocks", `/blocks/${item.name}`))
      : []),
    ...docs.map(
      (page): SearchDocument => ({
        url: page.url,
        title: page.title,
        group: "docs",
        path: page.breadcrumb.join(" / "),
        aliases: [],
        headings: page.headings,
      }),
    ),
  ];
}

/** The Orama documents: titles, aliases as keywords and headings as content. */
export function oramaIndexes(documents: readonly SearchDocument[]): Index[] {
  return documents.map((doc) => ({
    url: doc.url,
    title: doc.title,
    breadcrumbs: doc.path.split(" / "),
    keywords: doc.aliases.join(" "),
    content: doc.headings.join("\n"),
  }));
}

/** What the dialog shows for each result. */
export function searchEntries(documents: readonly SearchDocument[]): SearchEntry[] {
  return documents.map(({ url, title, group, path, pro }) => ({
    url,
    title,
    group,
    path,
    ...(pro ? { pro } : {}),
  }));
}
