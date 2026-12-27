import type { RegistryIndexEntry } from "@kolamui/schema";
import { libraryItemUrl } from "./motion-library.ts";
import type { SiteEnvironment } from "./release.ts";

/**
 * The registry items the site lists in search and llms.txt, read from the registry this build
 * serves: the public registry on production, the staging registry (internal items included) on
 * staging. The site build writes both before Next.js builds the pages.
 */

export type RegistryItem = RegistryIndexEntry;

/** The folder under public/ that holds the registry this build serves. */
export function registryFolder(environment: SiteEnvironment): string {
  return environment === "production" ? "r" : "r-staging";
}

/** A component's docs page: `/docs/components/<name>`. Effects have pages of their own. */
export function componentUrl(name: string): string {
  return `/docs/components/${name}`;
}

/** Effects are the components with a family (`meta.family`, such as "text" or "cards"). */
export function isEffect(item: Pick<RegistryItem, "meta">): boolean {
  return typeof item.meta?.family === "string";
}

/**
 * An item's page: for an effect, under Effects, Backgrounds or Interactions by its family; for any
 * other component, its docs page.
 */
export function itemPageUrl(item: Pick<RegistryItem, "name" | "meta">): string {
  return isEffect(item)
    ? libraryItemUrl(item.name, String(item.meta?.family))
    : componentUrl(item.name);
}

/** The index categories of components and their labels, in the component index's order. */
export const componentCategories: Readonly<Record<string, string>> = {
  "inputs-forms": "Inputs & forms",
  overlays: "Overlays",
  navigation: "Navigation",
  "data-display": "Data display",
  feedback: "Feedback",
  layout: "Layout",
  "date-time": "Date & time",
  media: "Media",
  "ai-chat": "AI & chat",
  advanced: "Advanced",
};

/** The label of an item's `meta.category`, or undefined when it has none the site knows. */
export function categoryLabel(item: Pick<RegistryItem, "meta">): string | undefined {
  const category = item.meta?.category;
  if (typeof category !== "string") return undefined;
  return (
    componentCategories[category] ??
    category.replace(/-/g, " ").replace(/^./, (first) => first.toUpperCase())
  );
}

/** Words an item is also found by: its `meta.keywords` and its name with spaces. */
export function itemAliases(item: Pick<RegistryItem, "name" | "meta">): string[] {
  const keywords = Array.isArray(item.meta?.keywords)
    ? item.meta.keywords.filter((word): word is string => typeof word === "string")
    : [];
  return [...new Set([item.name.replace(/-/g, " "), ...keywords])];
}

/** Released and listed: deprecated items keep their pages but leave lists and search. */
function listed(item: RegistryItem): boolean {
  return item.status !== "deprecated";
}

/** The components of an index, sorted by title. */
export function componentItems(items: readonly RegistryItem[]): RegistryItem[] {
  return items
    .filter((item) => item.kind === "component" && listed(item))
    .sort((a, b) => a.title.localeCompare(b.title));
}

/** The component effects of an index (kind `effect`, such as ripple), sorted by title. */
export function effectItems(items: readonly RegistryItem[]): RegistryItem[] {
  return items
    .filter((item) => item.kind === "effect" && listed(item))
    .sort((a, b) => a.title.localeCompare(b.title));
}

/** The blocks of an index, sorted by title. */
export function blockItems(items: readonly RegistryItem[]): RegistryItem[] {
  return items
    .filter((item) => item.kind === "block" && listed(item))
    .sort((a, b) => a.title.localeCompare(b.title));
}
