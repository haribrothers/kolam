import path from "node:path";
import { fallsBackToBaseUi, fetchItem, KolamError, resolveRegistry } from "@kolamui/registry";
import type { KolamJson, KolamLock } from "@kolamui/schema";
import type { Context } from "./context";
import type { Resolved, Source } from "./install";

const expandEnv = (value: string, env: Context["env"], scope: string) =>
  value.replace(/\$\{(\w+)\}/g, (_, name: string) => {
    const found = env[name];
    if (found === undefined) {
      throw new KolamError(
        "E_VALIDATION",
        `registries.${scope} uses \${${name}}, which isn't set in the environment.`,
        { fields: [{ path: `registries.${scope}.headers`, message: `Set ${name}.` }] },
      );
    }
    return found;
  });

/** The header that ties every registry request of one run together. */
export function runHeaders(ctx: Pick<Context, "runId">): Record<string, string> {
  return ctx.runId ? { "X-Kolam-Run": ctx.runId } : {};
}

/** Works out the registry for an item reference such as `dialog` or `@acme/card`. */
export function sourceFor(ref: string, ctx: Context, config: KolamJson): Source {
  if (/^https?:\/\//.test(ref)) {
    const url = new URL(ref);
    const name = path.posix.basename(url.pathname).replace(/\.json$/, "");
    const baseUrl = ref.slice(0, ref.lastIndexOf("/"));
    return {
      id: ref,
      name,
      registry: ref,
      config: { baseUrl, headers: { Accept: "application/json", ...runHeaders(ctx) } },
    };
  }
  const scoped = /^(@[a-z0-9-]+)\/([a-z0-9-]+)$/.exec(ref);
  if (scoped) {
    const [, scope, name] = scoped as unknown as [string, string, string];
    const entry = config.registries[scope];
    if (!entry) {
      throw new KolamError(
        "E_NOT_FOUND",
        `${scope} isn't in kolam.json. Add it to registries first.`,
      );
    }
    const template = typeof entry === "string" ? entry : entry.url;
    const headers: Record<string, string> = { Accept: "application/json", ...runHeaders(ctx) };
    if (typeof entry !== "string") {
      for (const [key, value] of Object.entries(entry.headers ?? {})) {
        headers[key] = expandEnv(value, ctx.env, scope);
      }
    }
    if (!template.endsWith("/{name}.json")) {
      throw new KolamError(
        "E_VALIDATION",
        `registries.${scope} must end with /{name}.json for now.`,
      );
    }
    return {
      id: ref,
      name,
      registry: scope,
      config: { baseUrl: template.slice(0, -"/{name}.json".length), headers },
    };
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(ref)) {
    throw new KolamError(
      "E_VALIDATION",
      `${ref} isn't an item name. Use a name such as button or @acme/card.`,
    );
  }
  const override = ctx.options.registry ?? ctx.env.KOLAM_REGISTRY_URL;
  const registry = resolveRegistry({ url: ctx.options.registry, env: ctx.env });
  return {
    id: ref,
    name: ref,
    registry: "kolam",
    config: { ...registry, headers: { ...registry.headers, ...runHeaders(ctx) } },
    ...(override ? { override: registry.baseUrl } : {}),
  };
}

/** A fetch that prints each request URL and its timing under --verbose, never header values. */
export function verboseFetch(ctx: Context): typeof fetch {
  return async (input, init) => {
    const started = performance.now();
    const response = await fetch(input, init);
    if (ctx.options.verbose) {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      process.stderr.write(
        `  GET ${url} ${response.status} ${Math.round(performance.now() - started)}ms\n`,
      );
    }
    return response;
  };
}

/** Fetches the requested items and everything they use, dependencies first, each once. */
export async function resolveAll(
  ctx: Context,
  config: KolamJson,
  lock: KolamLock,
  refs: string[],
): Promise<Resolved[]> {
  const order: Resolved[] = [];
  const seen = new Set<string>();
  const asked = new Set(refs);
  const fetchFn = verboseFetch(ctx);

  const visit = async (
    ref: string,
    requested: boolean,
    neededBy?: Resolved["neededBy"],
    parent?: Source,
  ) => {
    // A bare name in `uses` comes from the same registry as the item that uses it.
    const qualified =
      parent?.registry.startsWith("@") && !ref.startsWith("@") ? `${parent.registry}/${ref}` : ref;
    if (seen.has(qualified)) return;
    seen.add(qualified);
    // An item named on the command line counts as asked for, even when another one uses it.
    const isRequested = requested || asked.has(qualified);
    if (!isRequested && lock.items[qualified]) return;
    const source = sourceFor(qualified, ctx, config);
    const item = await fetchItem(source.config, source.name, { fetch: fetchFn });
    const resolved: Resolved = {
      source,
      item,
      requested: isRequested,
      ...(neededBy && !isRequested ? { neededBy } : {}),
    };
    for (const used of item.uses ?? []) {
      await visit(used, false, { id: source.id, version: item.version }, source);
    }
    order.push(resolved);
  };

  for (const ref of refs) await visit(ref, true);
  return order;
}

export function checkStatus(ctx: Context, config: KolamJson, entry: Resolved): void {
  const { item, source } = entry;
  if (item.status === "preview") {
    // A stable item's dependencies are never blocked; the build refuses that combination anyway.
    if (!config.allowPreview && entry.requested) {
      throw new KolamError(
        "E_PREVIEW_ITEM",
        `${source.id} is a preview. Set allowPreview to true in kolam.json to install it.`,
      );
    }
    ctx.out.warn(`${source.id} is a preview: its API may change before it's stable.`);
  }
  if (item.status === "deprecated") {
    ctx.out.warn(
      item.deprecatedBy
        ? `${source.id} is deprecated. Use ${item.deprecatedBy} instead.`
        : `${source.id} is deprecated.`,
    );
  }
  if (fallsBackToBaseUi(item, config)) {
    ctx.out.warn(`${source.id} has no Radix variant, so its Base UI file was installed.`);
  }
}
