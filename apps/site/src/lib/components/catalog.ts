import pagesJson from "@generated/component-docs.json";
import { registryItemDocs } from "../generated-data.ts";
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

/** The other pages in a component's index category, itself included, by title. */
export function categoryPages(category: string | undefined): ComponentPageData[] {
  return category ? pages.filter((page) => page.category === category) : [];
}

/**
 * The page as Markdown: the item docs the registry publishes as `/r/<name>.md`, so "Copy as
 * Markdown" copies exactly what agents read.
 */
export function componentPageMarkdown(name: string): string {
  return registryItemDocs(name) ?? "";
}
