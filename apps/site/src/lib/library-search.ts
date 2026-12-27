import type { LibraryPageId } from "./motion-library.ts";

/**
 * Finding items on the Effects, Backgrounds and Interactions pages: the family chips, the "3D
 * only" switch and the search box, and the address they are kept in.
 */

/** What the reader picked. `family` is "all" or one of the page's families. */
export interface LibraryFilter {
  family: string;
  /** Only items tagged "3D" or "WebGL". */
  depth: boolean;
  query: string;
}

export const noFilter: LibraryFilter = { family: "all", depth: false, query: "" };

/** An item or preset as the search box reads it. */
export interface LibraryEntry {
  name: string;
  title: string;
  description?: string;
  keywords?: readonly string[];
}

/** A match on another page: where it is and what it is called. */
export interface ElsewhereEntry extends LibraryEntry {
  page: LibraryPageId;
}

/** A motion preset, with its own page. */
export interface PresetEntry extends LibraryEntry {
  href: string;
}

/** The tags that count as 3D: turned in depth, or drawn with WebGL. */
export const depthTags: readonly string[] = ["3d", "webgl"];

const words = (text: string) => text.toLowerCase().split(/\s+/).filter(Boolean);

/** True when every word typed is somewhere in the item's name, title, line or keywords. */
export function matchesQuery(entry: LibraryEntry, query: string): boolean {
  const text = [
    entry.name,
    entry.name.replace(/-/g, " "),
    entry.title,
    entry.description ?? "",
    ...(entry.keywords ?? []),
  ]
    .join(" ")
    .toLowerCase();
  return words(query).every((word) => text.includes(word));
}

/** How many matches each other page has: "Also 1 on Interactions". Pages with none are left out. */
export function elsewhereCounts(
  entries: readonly ElsewhereEntry[],
  query: string,
): { page: LibraryPageId; count: number }[] {
  if (words(query).length === 0) return [];
  const counts = new Map<LibraryPageId, number>();
  for (const entry of entries) {
    if (matchesQuery(entry, query)) counts.set(entry.page, (counts.get(entry.page) ?? 0) + 1);
  }
  return [...counts].map(([page, count]) => ({ page, count }));
}

/** The filter an address asks for. A family the page doesn't have is ignored. */
export function readFilter(search: string, families: readonly string[]): LibraryFilter {
  const params = new URLSearchParams(search);
  const family = params.get("family") ?? "all";
  return {
    family: families.includes(family) ? family : "all",
    depth: params.get("3d") === "1",
    query: params.get("q") ?? "",
  };
}

/** The address for a filter, keeping the page's other values: "?family=cards&q=glow". */
export function writeFilter(search: string, filter: LibraryFilter): string {
  const params = new URLSearchParams(search);
  const set = (key: string, value: string) => (value ? params.set(key, value) : params.delete(key));
  set("family", filter.family === "all" ? "" : filter.family);
  set("3d", filter.depth ? "1" : "");
  set("q", filter.query.trim());
  const text = params.toString();
  return text ? `?${text}` : "";
}

/** Why nothing shows, and what to do next. `many` is the page's noun, such as "backgrounds". */
export function emptyMessage(
  { query, depth }: LibraryFilter,
  many: string,
  familyLabel: string | undefined,
): string {
  if (query.trim()) {
    return `No ${many} match "${query.trim()}". Try another word or clear the filters.`;
  }
  if (depth) return `No 3D ${many} here yet. Switch off 3D only or clear the filters.`;
  if (familyLabel) {
    return `Nothing in ${familyLabel} yet. Pick another family or clear the filters.`;
  }
  return `No ${many} are out yet.`;
}
