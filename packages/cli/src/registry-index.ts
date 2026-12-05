import { type RegistryConfig, resolveRegistry } from "@kolamui/registry";
import type { KolamJson } from "@kolamui/schema";
import { type RegistryIndex, registryIndex } from "@kolamui/schema";
import type { Context } from "./context";
import { runHeaders, verboseFetch } from "./resolve";

export interface Registry {
  /** `kolam` or a scope such as `@acme`. */
  name: string;
  url: string;
  config: RegistryConfig;
}

/** Kolam's registry and every scoped registry in kolam.json, with where their index lives. */
export function registriesOf(ctx: Context, config: KolamJson): Registry[] {
  const resolved = resolveRegistry({ url: ctx.options.registry, env: ctx.env });
  const kolam = { ...resolved, headers: { ...resolved.headers, ...runHeaders(ctx) } };
  const out: Registry[] = [{ name: "kolam", url: `${kolam.baseUrl}/index.json`, config: kolam }];
  for (const [scope, entry] of Object.entries(config.registries)) {
    const template = typeof entry === "string" ? entry : entry.url;
    const index = typeof entry === "string" ? undefined : entry.index;
    const headers: Record<string, string> = { Accept: "application/json", ...runHeaders(ctx) };
    if (typeof entry !== "string") {
      for (const [key, value] of Object.entries(entry.headers ?? {})) {
        headers[key] = value.replace(/\$\{(\w+)\}/g, (_, name: string) => ctx.env[name] ?? "");
      }
    }
    out.push({
      name: scope,
      url: index ?? template.replace("{name}", "index"),
      config: { baseUrl: template.slice(0, template.lastIndexOf("/")), headers },
    });
  }
  return out;
}

export type IndexResult = { ok: true; index: RegistryIndex } | { ok: false; status?: number };

/** Fetches a registry's index once; never throws. */
export async function fetchIndex(ctx: Context, registry: Registry): Promise<IndexResult> {
  try {
    const response = await verboseFetch(ctx)(registry.url, {
      headers: registry.config.headers,
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return { ok: false, status: response.status };
    const parsed = registryIndex.safeParse(await response.json());
    return parsed.success ? { ok: true, index: parsed.data } : { ok: false };
  } catch {
    return { ok: false };
  }
}
