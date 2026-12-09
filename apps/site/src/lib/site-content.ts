import { isPhaseFlagOn } from "@internal/config/flags";
import { phaseContext, siteEnvironment } from "./build.ts";
import { coverageUrl } from "./components/coverage.ts";
import { readRegistryItems } from "./generated-data.ts";
import { nodeText } from "./node-text.ts";
import { breadcrumbFor, pagesInOrder } from "./page-tree.ts";
import { builtPresetPages } from "./preset-pages.ts";
import { type SearchEntry, searchFieldLabel } from "./search.ts";
import { type DocsPageInfo, searchDocuments } from "./search-index.ts";
import { type DocsPage, source } from "./source.ts";

/** The docs pages this build publishes, in sidebar order. */
export function docsPagesInOrder(): DocsPage[] {
  const ordered = pagesInOrder(source.getPageTree().children)
    .map((item) => source.getNodePage(item))
    .filter((page): page is DocsPage => page !== undefined);
  // Pages the sidebar doesn't list still count, after the listed ones.
  const listed = new Set(ordered.map((page) => page.url));
  return [...ordered, ...source.getPages().filter((page) => !listed.has(page.url))];
}

export function docsPageInfo(page: DocsPage): DocsPageInfo {
  return {
    url: page.url,
    title: page.data.title,
    breadcrumb: breadcrumbFor(source.getPageTree(), page.url).map((crumb) => crumb.label),
    headings: page.data.toc.map((item) => nodeText(item.title)).filter(Boolean),
  };
}

/**
 * The search field's label, and what the dialog suggests before anything is typed: Installation,
 * kolam.json and All components, leaving out pages this build doesn't publish.
 */
export function searchDialogProps(): { label: string; suggestions: SearchEntry[] } {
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
    label: searchFieldLabel(isPhaseFlagOn("blocks", phaseContext)),
    suggestions: [
      ...docsSuggestion("installation"),
      ...docsSuggestion("kolam-json"),
      { url: "/docs/components", title: "All components", group: "components", path: "Components" },
    ],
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

/** Every search document of this build. */
export async function buildSearchDocuments() {
  return searchDocuments({
    docs: [...docsPagesInOrder().map(docsPageInfo), ...routePages],
    items: await registryItems(),
    presets: builtPresetPages(),
    phaseContext,
    environment: siteEnvironment,
  });
}
