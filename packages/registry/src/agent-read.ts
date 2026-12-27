import {
  type EffectControl,
  type EffectPreset,
  effectControl,
  effectPreset,
  type RegistryIndexEntry,
  type RegistryItem,
} from "@kolamui/schema";
import { KolamError } from "./errors";
import type { RegistryConfig } from "./registry-config";

// The read tools agents call (`kolam_search`, `kolam_get_item`), shared by the local MCP server
// and the hosted endpoint so both rank, describe and shape results the same way. Nothing here
// touches the file system.

/** At most this many items in one search result. */
export const searchResultLimit = 20;

/** One search hit, as `kolam_search` returns it. */
export interface SearchHit {
  name: string;
  registry: string;
  kind: string;
  title: string;
  summary: string;
  version: string;
  status: string;
  pro: boolean;
  install: string;
}

/** What `kolam_search` returns. */
export interface SearchResult {
  items: SearchHit[];
  total: number;
}

/** One registry's index entries, under the name results use (`kolam` or a scope like `@acme`). */
export interface IndexedRegistry {
  name: string;
  entries: readonly RegistryIndexEntry[];
}

/** Search words: lower case, at least two characters. */
export function searchWords(query: string): string[] {
  return query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 1);
}

/** The name an item installs by: bare for Kolam's own registry, `@scope/name` otherwise. */
export function qualifiedName(registry: string, name: string): string {
  return registry === "kolam" ? name : `${registry}/${name}`;
}

/** The command that installs an item. */
export const installCommand = (name: string) => `npx kolamui add ${name}`;

/**
 * Ranks index entries by how many of the query's words they match (a match in the name counts
 * most). Deprecated items are left out; ties sort by name. Refuses a query with no usable word.
 */
export function searchEntries(
  registries: readonly IndexedRegistry[],
  query: string,
  kind?: string,
): SearchResult {
  const wanted = searchWords(query);
  if (wanted.length === 0) {
    throw new KolamError("E_VALIDATION", "Search for at least one word, such as pricing.", {
      fields: [{ path: "query", message: "Use at least one word of two or more letters." }],
    });
  }
  const found: (SearchHit & { score: number })[] = [];
  for (const registry of registries) {
    for (const entry of registry.entries) {
      if (kind && entry.kind !== kind) continue;
      if (entry.status === "deprecated") continue;
      const keywords = Array.isArray(entry.meta?.keywords) ? entry.meta.keywords.join(" ") : "";
      const name = entry.name.toLowerCase();
      const text = `${entry.title} ${entry.summary ?? ""} ${keywords}`.toLowerCase();
      const score = wanted.reduce(
        (sum, word) => sum + (name.includes(word) ? 3 : text.includes(word) ? 1 : 0),
        0,
      );
      if (score === 0) continue;
      const qualified = qualifiedName(registry.name, entry.name);
      found.push({
        score,
        name: qualified,
        registry: registry.name,
        kind: entry.kind,
        title: entry.title,
        summary: entry.summary ?? entry.title,
        version: entry.version,
        status: entry.status,
        pro: Boolean(entry.pro),
        install: installCommand(qualified),
      });
    }
  }
  found.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  const items = found.slice(0, searchResultLimit).map(({ score: _score, ...item }) => item);
  return { items, total: found.length };
}

/** A file as `kolam_get_item` returns it: text with its content, binary files by path only. */
export type ItemFile = { path: string; content: string } | { path: string; encoding: "base64" };

/** What `kolam_get_item` returns. */
export interface ItemResult {
  name: string;
  registry: string;
  kind: string;
  title: string;
  summary: string;
  version: string;
  status: string;
  pro: boolean;
  uses: string[];
  packages: string[];
  files: ItemFile[];
  docs: string | null;
  usage: string | null;
  accessibility: string | null;
  /** The controls of a motion-library item's playground (`meta.controls`); null for others. */
  controls: EffectControl[] | null;
  /** Its named presets (`meta.presets`), the first of them its defaults; null for others. */
  presets: EffectPreset[] | null;
  install: string;
}

/** The parts of an item's result that depend on where it is installed. */
export interface ItemPlacement {
  /** The name it installs by (`button`, `@acme/data-card`). */
  id: string;
  registry: string;
  packages: string[];
  files: ItemFile[];
  docs: string | null;
}

/** Shapes an item for `kolam_get_item`. */
export function itemResult(item: RegistryItem, placement: ItemPlacement): ItemResult {
  return {
    name: placement.id,
    registry: placement.registry,
    kind: item.kind,
    title: item.title,
    summary: item.summary ?? item.title,
    version: item.version,
    status: item.status,
    pro: Boolean(item.pro),
    uses: item.uses ?? [],
    packages: placement.packages,
    files: placement.files,
    docs: placement.docs,
    usage: usageExample(item, placement.docs),
    accessibility: accessibilityNotes(item, placement.docs),
    controls: itemControls(item.meta),
    presets: itemPresets(item.meta),
    install: installCommand(placement.id),
  };
}

/**
 * A Pro item for `kolam_get_item` without access: what the index says about it, with no files,
 * packages or docs.
 */
export function metadataOnlyResult(entry: RegistryIndexEntry, registry: string): ItemResult {
  const id = qualifiedName(registry, entry.name);
  return {
    name: id,
    registry,
    kind: entry.kind,
    title: entry.title,
    summary: entry.summary ?? entry.title,
    version: entry.version,
    status: entry.status,
    pro: Boolean(entry.pro),
    uses: [],
    packages: [],
    files: [],
    docs: null,
    usage: null,
    accessibility: null,
    controls: itemControls(entry.meta),
    presets: itemPresets(entry.meta),
    install: installCommand(id),
  };
}

/**
 * An item's docs as Markdown: the `docs` field when the item carries it, otherwise the `.md` file
 * the registry serves next to the item JSON. Null when neither exists.
 */
export async function itemDocs(
  item: RegistryItem,
  registry: RegistryConfig,
  fetchFn: typeof fetch,
): Promise<string | null> {
  if (item.docs) return item.docs;
  try {
    const response = await fetchFn(`${registry.baseUrl}/${encodeURIComponent(item.name)}.md`, {
      headers: { ...registry.headers, Accept: "text/markdown, text/plain" },
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return null;
    const text = await response.text();
    return text.trim() === "" ? null : text;
  } catch {
    return null;
  }
}

/** The Markdown under the first heading that matches, up to the next heading of its level. */
function section(markdown: string, heading: RegExp): string | null {
  const lines = markdown.split(/\r?\n/);
  const start = lines.findIndex((line) => /^#{1,6}\s/.test(line) && heading.test(line));
  if (start === -1) return null;
  const level = /^(#+)/.exec(lines[start] as string)?.[1]?.length ?? 2;
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => {
    const match = /^(#+)\s/.exec(line);
    return match !== null && (match[1] as string).length <= level;
  });
  const body = (end === -1 ? rest : rest.slice(0, end)).join("\n").trim();
  return body === "" ? null : body;
}

const firstCodeBlock = (markdown: string) =>
  /```[\w-]*\n([\s\S]*?)```/.exec(markdown)?.[1]?.trimEnd() ?? null;

const stringOrList = (value: unknown): string | null => {
  if (typeof value === "string" && value.trim() !== "") return value;
  if (Array.isArray(value) && value.every((v) => typeof v === "string") && value.length > 0) {
    return value.map((v) => `- ${v}`).join("\n");
  }
  return null;
};

/** A usage example: `meta.usage`, else the first code block of the docs' Usage section. */
export function usageExample(item: RegistryItem, docs: string | null): string | null {
  const fromMeta = stringOrList(item.meta?.usage);
  if (fromMeta) return fromMeta;
  if (!docs) return null;
  const usage = section(docs, /usage|example/i);
  return (usage && firstCodeBlock(usage)) ?? firstCodeBlock(docs);
}

/**
 * The playground controls an item declares in `meta.controls`, each checked against the control
 * schema; null when it declares none. A malformed control is left out.
 */
export function itemControls(
  meta: Readonly<Record<string, unknown>> | undefined,
): EffectControl[] | null {
  const list = meta?.controls;
  if (!Array.isArray(list)) return null;
  return list.flatMap((control) => {
    const parsed = effectControl.safeParse(control);
    return parsed.success ? [parsed.data] : [];
  });
}

/** The named presets an item declares in `meta.presets`, read as `itemControls` reads controls. */
export function itemPresets(
  meta: Readonly<Record<string, unknown>> | undefined,
): EffectPreset[] | null {
  const list = meta?.presets;
  if (!Array.isArray(list)) return null;
  return list.flatMap((preset) => {
    const parsed = effectPreset.safeParse(preset);
    return parsed.success ? [parsed.data] : [];
  });
}

/** Accessibility notes: `meta.accessibility`, else the docs' Accessibility section. */
export function accessibilityNotes(item: RegistryItem, docs: string | null): string | null {
  const fromMeta = stringOrList(item.meta?.accessibility);
  if (fromMeta) return fromMeta;
  return docs ? section(docs, /accessib/i) : null;
}
