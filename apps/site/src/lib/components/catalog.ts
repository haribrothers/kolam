import pagesJson from "@generated/component-docs.json";
import { registryItemDocs } from "../generated-data.ts";
import type { ComponentPageData } from "./page-data.ts";
import {
  categoryNavGroups,
  familyNavGroups,
  isEffectPage,
  type PageNavGroups,
} from "./page-nav.ts";

/**
 * The component and effect pages this build publishes, recorded before the build
 * (scripts/component-docs.ts) from the components the served registry lists: internal ones on
 * staging, released ones on production. Effects have their pages at `/effects/<name>`.
 */

export type { ComponentPageData, PageNavGroups };

const pages = [...(pagesJson as ComponentPageData[])].sort((a, b) =>
  a.title.localeCompare(b.title),
);
const components = pages.filter((page) => !isEffectPage(page));
const effects = pages.filter(isEffectPage);

/** Every component page of this build, by title. Effects are left out. */
export function componentPages(): readonly ComponentPageData[] {
  return components;
}

export function componentPage(name: string): ComponentPageData | undefined {
  return components.find((page) => page.name === name);
}

/** Every effect page of this build, by title. */
export function effectPages(): readonly ComponentPageData[] {
  return effects;
}

export function effectPage(name: string): ComponentPageData | undefined {
  return effects.find((page) => page.name === name);
}

/** Every component page, grouped by index category in the index's order, each group by title. */
export function componentNavGroups(): PageNavGroups {
  return categoryNavGroups(pages);
}

/** Every effect page, grouped by family in the gallery's order, each group by title. */
export function effectNavGroups(): PageNavGroups {
  return familyNavGroups(pages);
}

/**
 * The page as Markdown: the item docs the registry publishes as `/r/<name>.md`, so "Copy as
 * Markdown" copies exactly what agents read.
 */
export function componentPageMarkdown(name: string): string {
  return registryItemDocs(name) ?? "";
}
