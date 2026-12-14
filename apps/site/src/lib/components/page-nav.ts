import { effectFamilyLabel, effectFamilyTitles } from "../effects-gallery.ts";
import { componentCategories } from "../registry-items.ts";

/**
 * How component and effect pages are told apart and listed in a page's menu. Effects are the
 * components with a family (`meta.family`); their pages sit at `/effects/<name>`, out of the
 * component index and the component menu.
 */

interface NavPage {
  name: string;
  title: string;
  category?: string | undefined;
  family?: string | undefined;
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

/** The effect pages, grouped by family in the gallery's order, each group by title. */
export function familyNavGroups(pages: readonly NavPage[]): PageNavGroups {
  const effects = pages.filter(isEffectPage).sort(byTitle);
  const order = Object.keys(effectFamilyTitles);
  const rank = (family: string) => {
    const index = order.indexOf(family);
    return index === -1 ? order.length : index;
  };
  const families = [...new Set(effects.map((page) => page.family as string))].sort(
    (a, b) => rank(a) - rank(b) || a.localeCompare(b),
  );
  return families.map((family) => ({
    id: family,
    label: effectFamilyLabel(family),
    items: effects
      .filter((page) => page.family === family)
      .map(({ name, title }) => ({ name, title })),
  }));
}
