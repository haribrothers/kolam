import type { RegistryConfig } from "@kolamui/registry";
import type { RegistryItem } from "@kolamui/schema";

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

/** Accessibility notes: `meta.accessibility`, else the docs' Accessibility section. */
export function accessibilityNotes(item: RegistryItem, docs: string | null): string | null {
  const fromMeta = stringOrList(item.meta?.accessibility);
  if (fromMeta) return fromMeta;
  return docs ? section(docs, /accessib/i) : null;
}
