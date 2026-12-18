/**
 * Site search: what the index holds, how results are grouped and narrowed, and the recent results
 * kept in the browser. Shared by the build (which writes the index) and the search dialog (which
 * reads it).
 */

/** The result groups, in the order the dialog lists them. */
export const searchGroups = [
  "pages",
  "components",
  "blocks",
  "examples",
  "motion",
  "icons",
  "styling",
  "docs",
] as const;
export type SearchGroup = (typeof searchGroups)[number];

export const searchGroupLabels: Record<SearchGroup, string> = {
  pages: "Pages",
  components: "Components",
  blocks: "Blocks",
  examples: "Examples",
  motion: "Motion",
  icons: "Icons",
  styling: "Styling",
  docs: "Docs",
};

/** The letter in the picture of a component, block, motion or docs result. */
export const searchGroupLetters: Partial<Record<SearchGroup, string>> = {
  components: "C",
  blocks: "B",
  motion: "M",
  docs: "D",
};

/** What a Styling result is. */
export const stylingKinds = ["theme", "look", "font", "pairing"] as const;
export type StylingKind = (typeof stylingKinds)[number];

/** One result search can open. */
export interface SearchEntry {
  url: string;
  title: string;
  group: SearchGroup;
  /** Where it lives, such as "Components / Forms" or "Themes · Grey on grey". */
  path: string;
  /** A Pro item: shows a "Pro" tag. Only set once Pro items are listed. */
  pro?: boolean;
  /** A block that isn't stable yet: shows its status as a badge. */
  status?: "internal" | "preview";
  /** What a Styling result is. */
  kind?: StylingKind;
  /**
   * What its picture shows: a page's or an icon's icon name, an example's chart type (or
   * "table"), a look's id, or a font's id (a pairing's heading font).
   */
  visual?: string;
  /** The CSS family of a font, or of a pairing's heading font. */
  family?: string;
  /** A theme's picture: its light ground, its dark ground and its accent. */
  swatch?: readonly [string, string, string];
  /** The words a page is also known by: a page counts as a result only when one matches. */
  aka?: readonly string[];
}

/** What the index searches for an entry: its title, the words it is also known by, its text. */
export interface SearchDocument extends SearchEntry {
  aliases: string[];
  headings: string[];
  /** The title the index matches, when it differs from the one shown ("Glass in detail"). */
  indexTitle?: string;
}

/** The search field's label and placeholder. */
export const searchFieldLabel = "Search Kolam";
export const searchPlaceholder = "Search components, docs, icons, themes…";

/** At most this many results show in each group under All. */
export const resultsPerGroup = 5;
/** Pages show at most two rows under All, and Icons three before the row that searches the pack. */
export const groupLimits: Partial<Record<SearchGroup, number>> = { pages: 2, icons: 3 };

/** How many opened results the Recent group keeps. */
export const recentLimit = 5;

/** Where the recent results are kept in the browser; nothing is sent to a server. */
export const recentStorageKey = "kolam-search-recent";

/** Where /icons keeps the pack last chosen there, which search follows. */
export const iconPackStorageKey = "kolam-icons-pack";

/**
 * Search settings shared by the build and the browser: titles weigh most, then aliases, then
 * other text; a typo of one letter still matches. The limit covers a scope's whole kind.
 */
export const searchParams = {
  limit: 400,
  tolerance: 1,
  properties: ["title", "keywords", "content"],
  boost: { title: 3, keywords: 2, content: 1 },
} as const;

/** What search can be narrowed to: a group, or one kind of Styling. */
export const scopeIds = [
  "all",
  "pages",
  "components",
  "blocks",
  "examples",
  "motion",
  "icons",
  "styling",
  "themes",
  "looks",
  "fonts",
  "docs",
] as const;
export type ScopeId = (typeof scopeIds)[number];

export const scopeLabels: Record<ScopeId, string> = {
  all: "All",
  pages: "Pages",
  components: "Components",
  blocks: "Blocks",
  examples: "Examples",
  motion: "Motion",
  icons: "Icons",
  styling: "Styling",
  themes: "Themes",
  looks: "Looks",
  fonts: "Fonts",
  docs: "Docs",
};

/** The chips under the field, in order. Blocks is left out until blocks are listed. */
export const chipScopes = [
  "all",
  "components",
  "blocks",
  "examples",
  "motion",
  "icons",
  "styling",
  "docs",
] as const satisfies readonly ScopeId[];
export type ChipScope = (typeof chipScopes)[number];

/** The prefixes that narrow search when typed at the start of the field, plurals included. */
const prefixScopes: Readonly<Record<string, ScopeId>> = {
  component: "components",
  components: "components",
  block: "blocks",
  blocks: "blocks",
  example: "examples",
  examples: "examples",
  motion: "motion",
  icon: "icons",
  icons: "icons",
  theme: "themes",
  themes: "themes",
  look: "looks",
  looks: "looks",
  font: "fonts",
  fonts: "fonts",
  type: "fonts",
  doc: "docs",
  docs: "docs",
  page: "pages",
  pages: "pages",
};

/**
 * The scope a typed prefix asks for and the text after it, when the field starts with one of the
 * prefixes (`icon:arrow`). A prefix anywhere else is plain text. Scopes not in `available` are
 * plain text too.
 */
export function parseScope(
  value: string,
  available: readonly ScopeId[] = scopeIds,
): { scope: ScopeId; rest: string } | undefined {
  const match = /^\s*([a-z]+):\s*/i.exec(value);
  if (!match?.[1]) return undefined;
  const scope = prefixScopes[match[1].toLowerCase()];
  if (!scope || !available.includes(scope)) return undefined;
  return { scope, rest: value.slice(match[0].length) };
}

/** The group a scope lists from; All lists from every group. */
export function scopeGroup(scope: ScopeId): SearchGroup | undefined {
  if (scope === "all") return undefined;
  if (scope === "themes" || scope === "looks" || scope === "fonts") return "styling";
  return scope;
}

/** The chip a scope selects: Themes, Looks and Fonts select Styling; Pages selects none. */
export function scopeChip(scope: ScopeId): ChipScope | undefined {
  if (scope === "pages") return undefined;
  if (scope === "themes" || scope === "looks" || scope === "fonts") return "styling";
  return scope;
}

/** Whether an entry belongs to a scope. */
export function inScope(entry: SearchEntry, scope: ScopeId): boolean {
  if (scope === "all") return true;
  if (scope === "themes") return entry.kind === "theme";
  if (scope === "looks") return entry.kind === "look";
  if (scope === "fonts") return entry.kind === "font" || entry.kind === "pairing";
  return entry.group === scope;
}

const words = (text: string) =>
  text
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

/**
 * Whether a page counts as a result: a word of its title or of the words it is also known by
 * starts with every word of the query. Pages lead the list, so a loose match there would push
 * everything else down.
 */
export function pageMatches(entry: SearchEntry, query: string): boolean {
  const asked = words(query);
  if (asked.length === 0) return true;
  const own = [entry.title, ...(entry.aka ?? [])].flatMap(words);
  return asked.every((word) => own.some((item) => item.startsWith(word)));
}

/** Whether an entry's title is exactly the query, ignoring case and spaces around it. */
export function isExactMatch(entry: SearchEntry, query: string): boolean {
  const asked = query.trim().toLowerCase();
  return asked !== "" && entry.title.trim().toLowerCase() === asked;
}

export interface ResultSection {
  group: SearchGroup;
  heading: string;
  /** The entries shown: under All, at most the group's limit. */
  entries: SearchEntry[];
  /** How many entries matched, before the limit. */
  count: number;
}

/**
 * Turns ranked result URLs into sections, keeping the rank inside each group. Groups follow the
 * fixed order, except that groups with an entry titled exactly as the query move to the top
 * (still in the fixed order among themselves). Under All each group shows at most five entries
 * (Pages two, Icons three); a scope shows only its kind, without a limit. URLs without an entry
 * are skipped.
 */
export function groupResults(
  urls: readonly string[],
  entries: ReadonlyMap<string, SearchEntry>,
  { scope = "all", query = "" }: { scope?: ScopeId; query?: string } = {},
): ResultSection[] {
  const byGroup = new Map<SearchGroup, SearchEntry[]>();
  const seen = new Set<string>();
  for (const url of urls) {
    const entry = entries.get(url);
    if (!entry || seen.has(url)) continue;
    seen.add(url);
    if (!inScope(entry, scope)) continue;
    if (entry.group === "pages" && !pageMatches(entry, query)) continue;
    const list = byGroup.get(entry.group) ?? [];
    list.push(entry);
    byGroup.set(entry.group, list);
  }
  const sections = searchGroups.flatMap((group): ResultSection[] => {
    const list = byGroup.get(group);
    if (!list?.length) return [];
    const limit = scope === "all" ? (groupLimits[group] ?? resultsPerGroup) : list.length;
    const heading = scope === "all" ? searchGroupLabels[group] : scopeLabels[scope];
    return [{ group, heading, entries: list.slice(0, limit), count: list.length }];
  });
  const exact = (section: ResultSection) =>
    section.entries.some((entry) => isExactMatch(entry, query));
  return [...sections.filter(exact), ...sections.filter((section) => !exact(section))];
}

/** Every entry of a scope, grouped, for a scope chosen with nothing typed. */
export function scopeListing(entries: readonly SearchEntry[], scope: ScopeId): ResultSection[] {
  const map = new Map(entries.map((entry) => [entry.url, entry]));
  return groupResults(
    entries.map((entry) => entry.url),
    map,
    { scope },
  );
}

/** Each chip's count: the matches in its group, and All the matches in every group. */
export function chipCounts(sections: readonly ResultSection[]): Record<ChipScope, number> {
  const counts = Object.fromEntries(chipScopes.map((chip) => [chip, 0])) as Record<
    ChipScope,
    number
  >;
  for (const section of sections) {
    counts.all += section.count;
    const chip = scopeChip(section.group);
    if (chip && chip !== "all") counts[chip] += section.count;
  }
  return counts;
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

/**
 * The next tile in a grid of sections, `columns` tiles to a row, for an arrow key: ← and → step
 * through every tile, ↑ and ↓ move a row, into the next or previous section at the same column.
 * `sizes` is how many tiles each section has.
 */
export function moveInGrid(
  index: number,
  key: "ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown",
  sizes: readonly number[],
  columns: number,
): number {
  const total = sizes.reduce((sum, size) => sum + size, 0);
  if (total === 0) return -1;
  if (index < 0) return 0;
  if (key === "ArrowRight") return Math.min(index + 1, total - 1);
  if (key === "ArrowLeft") return Math.max(index - 1, 0);
  let first = 0;
  let at = 0;
  while (at < sizes.length && index >= first + (sizes[at] ?? 0)) {
    first += sizes[at] ?? 0;
    at++;
  }
  const size = sizes[at] ?? 0;
  const place = index - first;
  const column = place % columns;
  if (key === "ArrowDown") {
    if (place + columns < size) return index + columns;
    const lastRow = Math.floor((size - 1) / columns);
    if (Math.floor(place / columns) < lastRow) return first + size - 1;
    const next = sizes[at + 1];
    return next ? first + size + Math.min(column, next - 1) : index;
  }
  if (place - columns >= 0) return index - columns;
  const previous = sizes[at - 1];
  if (!previous) return index;
  const lastRowStart = Math.floor((previous - 1) / columns) * columns;
  return first - previous + Math.min(lastRowStart + column, previous - 1);
}

const isText = (value: unknown): value is string => typeof value === "string";

function isEntry(value: unknown): value is SearchEntry {
  if (!value || typeof value !== "object") return false;
  const entry = value as Record<string, unknown>;
  return (
    isText(entry.url) &&
    isText(entry.title) &&
    isText(entry.path) &&
    (searchGroups as readonly unknown[]).includes(entry.group) &&
    (entry.kind === undefined || (stylingKinds as readonly unknown[]).includes(entry.kind)) &&
    (entry.visual === undefined || isText(entry.visual)) &&
    (entry.family === undefined || isText(entry.family)) &&
    (entry.swatch === undefined ||
      (Array.isArray(entry.swatch) && entry.swatch.length === 3 && entry.swatch.every(isText)))
  );
}

/** Reads the recent results; anything unreadable counts as no history. */
export function parseRecent(raw: string | null): SearchEntry[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter(isEntry).slice(0, recentLimit) : [];
  } catch {
    return [];
  }
}

/** Puts an opened result first, with its kind and picture, without repeats, keeping the last five. */
export function addRecent(recent: readonly SearchEntry[], entry: SearchEntry): SearchEntry[] {
  const { url, title, group, path, kind, visual, family, swatch } = entry;
  const kept: SearchEntry = {
    url,
    title,
    group,
    path,
    ...(kind ? { kind } : {}),
    ...(visual ? { visual } : {}),
    ...(family ? { family } : {}),
    ...(swatch ? { swatch } : {}),
  };
  return [kept, ...recent.filter((item) => item.url !== url)].slice(0, recentLimit);
}

export function removeRecent(recent: readonly SearchEntry[], url: string): SearchEntry[] {
  return recent.filter((item) => item.url !== url);
}
