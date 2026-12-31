/** What the redirects and the static build read of the served registry's index. */
export interface IndexItem {
  name: string;
  kind?: string;
  meta?: { group?: unknown; preview?: unknown; routes?: string[] };
}

/**
 * Addresses that name a block without its category (`/blocks/<name>`, which search and older links
 * use) lead to the block's page, and an example of the Tables or Charts gallery to its card there.
 */
export function blockRedirects(
  items: readonly IndexItem[],
): { source: string; destination: string; permanent: boolean }[] {
  return items.flatMap(({ name, kind, meta }) => {
    if (kind !== "block" || typeof meta?.preview !== "string") return [];
    const destination =
      meta.preview === `/preview/${name}`
        ? typeof meta.group === "string" && `/blocks/${meta.group}/${name}`
        : meta.preview;
    return destination ? [{ source: `/blocks/${name}`, destination, permanent: true }] : [];
  });
}
