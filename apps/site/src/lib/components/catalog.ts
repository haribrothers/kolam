import pagesJson from "@generated/component-docs.json";
import componentEffectsJson from "@generated/component-effects.json";
import {
  type ComponentEffectCard,
  type ComponentEffectPage,
  componentEffectCards,
  componentEffectNavGroup,
} from "../component-effects.ts";
import { registryItemDocs } from "../generated-data.ts";
import type { LibraryPageId } from "../motion-library.ts";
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
 * staging, released ones on production. Effects have
 * their pages under Effects, Backgrounds or Interactions, by family.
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

const componentEffects = [...(componentEffectsJson as ComponentEffectPage[])].sort((a, b) =>
  a.title.localeCompare(b.title),
);

/** Every component effect page of this build (ripple and the like), by title. */
export function componentEffectPages(): readonly ComponentEffectPage[] {
  return componentEffects;
}

export function componentEffectPage(name: string): ComponentEffectPage | undefined {
  return componentEffects.find((page) => page.name === name);
}

/** The gallery's "Component effects" cards: the ones that are out, then the ones to come. */
export function componentEffectGalleryCards(): ComponentEffectCard[] {
  return componentEffectCards(componentEffects);
}

/**
 * The menu of a library page: its items under the page's own families, each by title. On
 * Interactions the component effects come first, with the ones to come marked.
 */
export function libraryNavGroups(page: LibraryPageId): PageNavGroups {
  return [
    ...(page === "interactions" ? componentEffectNavGroup(componentEffectGalleryCards()) : []),
    ...familyNavGroups(pages, page),
  ];
}

/**
 * The page as Markdown: the item docs the registry publishes as `/r/<name>.md`, so "Copy as
 * Markdown" copies exactly what agents read.
 */
export function componentPageMarkdown(name: string): string {
  return registryItemDocs(name) ?? "";
}
