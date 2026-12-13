import { componentCategories } from "../registry-items.ts";

/**
 * The component index: one card per published component with an index category, the category
 * chips that have at least one card, and the name-or-keyword filter.
 */

export interface IndexEntry {
  name: string;
  title: string;
  category: string;
  keywords: string[];
  /** False for Base UI-only items, which show "Base UI only" when Radix is picked. */
  radix: boolean;
  /** The first published version is under 60 days old. */
  isNew: boolean;
  /** Still a preview: the card carries the Preview badge. */
  preview: boolean;
  /** Kit items open their full demo instead of a docs page. */
  demo?: string;
  /** The third-party libraries it is built on, by name, each a neutral chip on the card. */
  libraries: string[];
}

export interface IndexChip {
  id: string;
  label: string;
}

/** The ten index categories, in chip order. */
export const indexCategories: readonly IndexChip[] = Object.entries(componentCategories).map(
  ([id, label]) => ({ id, label }),
);

/** Cards for the pages that have an index category, by title; the rest get a page only. */
export function indexEntries(
  pages: readonly {
    name: string;
    title: string;
    category?: string | undefined;
    keywords: string[];
    primitives: string[];
    isNew?: boolean;
    status?: string | undefined;
    demo?: string | undefined;
    libraries?: readonly { name: string }[];
  }[],
  categories: readonly IndexChip[] = indexCategories,
): IndexEntry[] {
  const known = new Set(categories.map((category) => category.id));
  return pages
    .filter((page) => page.category !== undefined && known.has(page.category))
    .map((page) => ({
      name: page.name,
      title: page.title,
      category: page.category as string,
      keywords: page.keywords,
      radix: page.primitives.includes("radix"),
      isNew: page.isNew ?? false,
      preview: page.status === "preview",
      libraries: (page.libraries ?? []).map((library) => library.name),
      ...(page.demo ? { demo: page.demo } : {}),
    }))
    .sort((a, b) => a.title.localeCompare(b.title));
}

/** "All" and every category with at least one card, in chip order. */
export function visibleChips(
  entries: readonly IndexEntry[],
  categories: readonly IndexChip[] = indexCategories,
): IndexChip[] {
  const used = new Set(entries.map((entry) => entry.category));
  return [{ id: "all", label: "All" }, ...categories.filter((category) => used.has(category.id))];
}

/**
 * A card matches when the query is part of its name or title, or begins one of the words of a
 * keyword, so "date" finds Date picker and Calendar but not a keyword such as "update".
 */
export function matchesQuery(entry: IndexEntry, query: string): boolean {
  const wanted = query.trim().toLowerCase();
  if (!wanted) return true;
  if (entry.name.includes(wanted.replace(/\s+/g, "-"))) return true;
  if (entry.title.toLowerCase().includes(wanted)) return true;
  return entry.keywords.some((keyword) => {
    const lower = keyword.toLowerCase();
    return (
      lower.startsWith(wanted) || lower.split(/[\s-]+/).some((word) => word.startsWith(wanted))
    );
  });
}

export function filterEntries(
  entries: readonly IndexEntry[],
  { category, query }: { category: string; query: string },
): IndexEntry[] {
  return entries.filter(
    (entry) => (category === "all" || entry.category === category) && matchesQuery(entry, query),
  );
}

export function countLabel(count: number): string {
  return `${count} ${count === 1 ? "component" : "components"}`;
}
