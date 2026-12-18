import {
  type LibraryPageId,
  libraryFamilyId,
  libraryPageOf,
  libraryPages,
} from "../motion-library.ts";
import { componentCategories } from "../registry-items.ts";

/**
 * How component and effect pages are told apart and listed in a page's menu. Effects are the
 * components with a family (`meta.family`); their pages sit under Effects, Backgrounds or
 * Interactions, out of the component index and the component menu.
 */

interface NavPage {
  name: string;
  title: string;
  category?: string | undefined;
  family?: string | undefined;
  group?: string | undefined;
}

/** Pages under group headings, for a page's menu. */
export type PageNavGroups = {
  id: string;
  label: string;
  /** An item marked `soon` has no page yet: it is listed, not linked. */
  items: { name: string; title: string; soon?: boolean }[];
}[];

export function isEffectPage(page: Pick<NavPage, "family">): boolean {
  return page.family !== undefined;
}

const byTitle = (a: NavPage, b: NavPage) => a.title.localeCompare(b.title);

/** The component pages, effects left out, grouped by index category in the index's order. */
export function categoryNavGroups(pages: readonly NavPage[]): PageNavGroups {
  const components = pages.filter((page) => !isEffectPage(page)).sort(byTitle);
  return Object.entries(componentCategories)
    .map(([id, label]) => ({
      id,
      label,
      items: components
        .filter((page) => page.category === id)
        .map(({ name, title }) => ({ name, title })),
    }))
    .filter((group) => group.items.length > 0);
}

/** One library page's items, grouped as the page groups them, each group by title. */
export function familyNavGroups(pages: readonly NavPage[], page: LibraryPageId): PageNavGroups {
  const items = pages
    .filter((item) => isEffectPage(item) && libraryPageOf(item.family).id === page)
    .sort(byTitle);
  return libraryPages[page].families
    .map(({ id, label }) => ({
      id,
      label,
      items: items
        .filter((item) => libraryFamilyId(item) === id)
        .map(({ name, title }) => ({ name, title })),
    }))
    .filter((group) => group.items.length > 0);
}
