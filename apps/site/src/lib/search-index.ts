import { isPhaseFlagOn, type PhaseContext } from "@internal/config/flags";
import type { Index } from "fumadocs-core/search/server";
import {
  blockItems,
  categoryLabel,
  componentItems,
  componentUrl,
  itemAliases,
  type RegistryItem,
} from "./registry-items.ts";
import { type SearchDocument, type SearchEntry, searchGroupLabels } from "./search.ts";

/** A docs page as the search index sees it. */
export interface DocsPageInfo {
  url: string;
  title: string;
  /** The breadcrumb labels above its title, such as ["Docs", "Getting started"]. */
  breadcrumb: string[];
  headings: string[];
}

/** Where an item lives: its group and, when it has one, its category. */
function itemPath(group: string, item: RegistryItem): string {
  const category = categoryLabel(item);
  return category ? `${group} / ${category}` : group;
}

/**
 * Everything search can find: components (from the registry this build serves), blocks once
 * phase 4 ships, and the docs pages this build publishes. Pro tags show once phase 6 ships.
 */
export function searchDocuments({
  docs,
  items,
  phaseContext,
}: {
  docs: readonly DocsPageInfo[];
  items: readonly RegistryItem[];
  phaseContext?: PhaseContext;
}): SearchDocument[] {
  const showPro = isPhaseFlagOn("pricing", phaseContext);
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
    ...componentItems(items).map((item) => fromItem(item, "components", componentUrl(item.name))),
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
