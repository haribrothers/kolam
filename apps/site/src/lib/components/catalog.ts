import pagesJson from "@generated/component-docs.json";
import { registryItemDocs } from "../generated-data.ts";
import { componentCategories } from "../registry-items.ts";
import type { ComponentPageData } from "./page-data.ts";

/**
 * The component pages this build publishes, recorded before the build (scripts/component-docs.ts)
 * from the components the served registry lists: internal ones on staging, released ones on
 * production.
 */

export type { ComponentPageData };

const pages = [...(pagesJson as ComponentPageData[])].sort((a, b) =>
  a.title.localeCompare(b.title),
);

/** Every component page of this build, by title. */
export function componentPages(): readonly ComponentPageData[] {
  return pages;
}

export function componentPage(name: string): ComponentPageData | undefined {
  return pages.find((page) => page.name === name);
}

/** Every component page, grouped by index category in the index's order, each group by title. */
export function componentNavGroups(): {
  id: string;
  label: string;
  items: { name: string; title: string }[];
}[] {
  return Object.entries(componentCategories)
    .map(([id, label]) => ({
      id,
      label,
      items: pages
        .filter((page) => page.category === id)
        .map(({ name, title }) => ({ name, title })),
    }))
    .filter((group) => group.items.length > 0);
}

/**
 * The page as Markdown: the item docs the registry publishes as `/r/<name>.md`, so "Copy as
 * Markdown" copies exactly what agents read.
 */
export function componentPageMarkdown(name: string): string {
  return registryItemDocs(name) ?? "";
}
