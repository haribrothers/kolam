import type { Context } from "../context";
import { parseConfig, readConfig } from "../project/config";
import { fetchIndex, registriesOf } from "../registry-index";

export interface SearchOptions {
  kind?: string;
  limit?: string;
  all?: boolean;
}

/** `kolam search <query>`: matching items from Kolam's index and every registry in kolam.json. */
export async function search(
  ctx: Context,
  options: SearchOptions,
  args: string[],
): Promise<unknown> {
  const { out } = ctx;
  const query = args.join(" ").trim().toLowerCase();
  const config =
    (await readConfig(ctx.cwd))?.config ?? parseConfig({ tailwind: { css: "app/globals.css" } });
  const limit = Number(options.limit ?? 20);
  const found: {
    rank: number;
    name: string;
    registry: string;
    kind: string;
    summary: string;
    status: string;
    pro: boolean;
    install: string;
  }[] = [];

  for (const registry of registriesOf(ctx, config)) {
    const result = await fetchIndex(ctx, registry);
    if (!result.ok) {
      out.warn(`Couldn’t reach the registry at ${registry.config.baseUrl}.`);
      continue;
    }
    for (const entry of result.index.items) {
      if (options.kind && entry.kind !== options.kind) continue;
      if (entry.status === "deprecated" && !options.all) continue;
      const inName = entry.name.toLowerCase().includes(query);
      const inText = `${entry.title} ${entry.summary ?? ""}`.toLowerCase().includes(query);
      if (!inName && !inText) continue;
      const name = registry.name === "kolam" ? entry.name : `${registry.name}/${entry.name}`;
      found.push({
        rank: inName ? 0 : 1,
        name,
        registry: registry.name,
        kind: entry.kind,
        summary: entry.summary ?? entry.title,
        status: entry.status,
        pro: Boolean(entry.pro),
        install: `npx kolamui add ${name}`,
      });
    }
  }

  found.sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name));
  const shown = found.slice(0, limit);
  if (!out.json) {
    if (found.length === 0) out.line(`No items match "${args.join(" ")}".`);
    for (const item of shown) {
      const tags = [
        item.pro ? "Pro" : "",
        item.status === "preview" ? "Preview" : "",
        item.status === "deprecated" ? "Deprecated" : "",
      ].filter(Boolean);
      out.line([item.name, item.kind, item.summary, item.install, ...tags].join(" · "));
    }
    if (found.length > shown.length) {
      out.line(`Showing ${shown.length} of ${found.length}. Narrow your search or use --limit.`);
    }
  }
  return { items: shown.map(({ rank: _rank, ...item }) => item), total: found.length };
}
