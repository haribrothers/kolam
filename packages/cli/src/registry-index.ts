import {
  type RegistryConfig,
  registryIndexUrl,
  resolveRegistry,
  scopedRegistry,
} from "@kolamui/registry";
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
    // An unset header variable sends an empty value; search reports the registry's answer.
    const env = new Proxy(ctx.env, { get: (target, key: string) => target[key] ?? "" });
    const registry = scopedRegistry(scope, entry, env);
    const config = { ...registry, headers: { ...registry.headers, ...runHeaders(ctx) } };
    out.push({ name: scope, url: registryIndexUrl(config), config });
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
