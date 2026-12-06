/**
 * Docs search: what the index holds, how results are grouped and the recent pages kept in the
 * browser. Shared by the build (which writes the index) and the search dialog (which reads it).
 */

/** The result groups, in the order the dialog lists them. */
export const searchGroups = ["components", "blocks", "docs"] as const;
export type SearchGroup = (typeof searchGroups)[number];

export const searchGroupLabels: Record<SearchGroup, string> = {
  components: "Components",
  blocks: "Blocks",
  docs: "Docs",
};

/** The letter in a result's icon square. */
export const searchGroupLetters: Record<SearchGroup, string> = {
  components: "C",
  blocks: "B",
  docs: "D",
};

/** One page search can open. */
export interface SearchEntry {
  url: string;
  title: string;
  group: SearchGroup;
  /** Where the page lives, such as "Components / Forms" or "Docs / Getting started". */
  path: string;
  /** A Pro item: shows a "Pro" tag. Only set once Pro items are listed. */
  pro?: boolean;
}

/** What the index searches for an entry: its title, the words it is also known by, its headings. */
export interface SearchDocument extends SearchEntry {
  aliases: string[];
  headings: string[];
}

/** The search field's label: it names blocks only once blocks are listed. */
export function searchFieldLabel(blocksListed: boolean): string {
  return blocksListed ? "Search docs, components and blocks" : "Search docs and components";
}

/** At most this many results show in each group. */
export const resultsPerGroup = 5;

/** How many opened pages the Recent group keeps. */
export const recentLimit = 5;

/** Where the recent pages are kept in the browser; nothing is sent to a server. */
export const recentStorageKey = "kolam-search-recent";

/**
 * Search settings shared by the build and the browser: titles weigh most, then aliases, then
 * headings; a typo of one letter still matches.
 */
export const searchParams = {
  limit: 100,
  tolerance: 1,
  properties: ["title", "keywords", "content"],
  boost: { title: 3, keywords: 2, content: 1 },
} as const;

export interface ResultSection {
  group: SearchGroup;
  heading: string;
  entries: SearchEntry[];
}

/**
 * Turns ranked result URLs into sections in group order, at most five per group, keeping the rank
 * inside each group. URLs without an entry are skipped.
 */
export function groupResults(
  urls: readonly string[],
  entries: ReadonlyMap<string, SearchEntry>,
): ResultSection[] {
  const byGroup = new Map<SearchGroup, SearchEntry[]>();
  const seen = new Set<string>();
  for (const url of urls) {
    const entry = entries.get(url);
    if (!entry || seen.has(url)) continue;
    seen.add(url);
    const list = byGroup.get(entry.group) ?? [];
    if (list.length < resultsPerGroup) list.push(entry);
    byGroup.set(entry.group, list);
  }
  return searchGroups.flatMap((group) => {
    const list = byGroup.get(group);
    return list?.length ? [{ group, heading: searchGroupLabels[group], entries: list }] : [];
  });
}

/** "3 results", announced politely as results change. */
export function resultCountText(count: number): string {
  if (count === 0) return "No results";
  return count === 1 ? "1 result" : `${count} results`;
}

/** The next highlighted index after an arrow key: it moves across groups and wraps at the ends. */
export function moveHighlight(current: number, count: number, by: 1 | -1): number {
  if (count === 0) return -1;
  if (current < 0) return by === 1 ? 0 : count - 1;
  return (current + by + count) % count;
}

function isEntry(value: unknown): value is SearchEntry {
  if (!value || typeof value !== "object") return false;
  const entry = value as Record<string, unknown>;
  return (
    typeof entry.url === "string" &&
    typeof entry.title === "string" &&
    typeof entry.path === "string" &&
    (searchGroups as readonly unknown[]).includes(entry.group)
  );
}

/** Reads the recent pages; anything unreadable counts as no history. */
export function parseRecent(raw: string | null): SearchEntry[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter(isEntry).slice(0, recentLimit) : [];
  } catch {
    return [];
  }
}

/** Puts an opened page first, without repeats, keeping the last five. */
export function addRecent(recent: readonly SearchEntry[], entry: SearchEntry): SearchEntry[] {
  const { url, title, group, path } = entry;
  return [{ url, title, group, path }, ...recent.filter((item) => item.url !== url)].slice(
    0,
    recentLimit,
  );
}

export function removeRecent(recent: readonly SearchEntry[], url: string): SearchEntry[] {
  return recent.filter((item) => item.url !== url);
}
