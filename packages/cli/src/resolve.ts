import path from "node:path";
import {
  fallsBackToBaseUi,
  fetchItem,
  GithubRegistry,
  githubRegistryName,
  isGithubSource,
  isKolamError,
  KolamError,
  parseGithubRegistry,
  parseGithubSource,
  type RegistryConfig,
  registryIndexUrl,
  resolveRegistry,
  scopedRegistry,
  useCandidates,
} from "@kolamui/registry";
import type { KolamJson, KolamLock, LockedItem, RegistryItem } from "@kolamui/schema";
import semver from "semver";
import type { Context } from "./context";
import type { Resolved, Source } from "./install";
import { nearestName } from "./nearest-name";
import { fetchIndex } from "./registry-index";

/** The header that ties every registry request of one run together. */
export function runHeaders(ctx: Pick<Context, "runId">): Record<string, string> {
  return ctx.runId ? { "X-Kolam-Run": ctx.runId } : {};
}

/** A source fetched over HTTP: Kolam, a scoped registry or an item URL. */
export type HttpSource = Source & { config: RegistryConfig };

/** Works out the registry for an item reference such as `dialog` or `@acme/card`. */
export function sourceFor(ref: string, ctx: Context, config: KolamJson): HttpSource {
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
        `No registry for ${scope}. Add it to registries in kolam.json.`,
      );
    }
    const registry = scopedRegistry(scope, entry, ctx.env);
    return {
      id: ref,
      name,
      registry: scope,
      config: { ...registry, headers: { ...registry.headers, ...runHeaders(ctx) } },
    };
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(ref)) {
    throw new KolamError(
      "E_VALIDATION",
      `${ref} isn't an item name. Use a name such as button, @acme/card or github:acme/acme-ui/card.`,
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

const githubClients = new WeakMap<Context, GithubRegistry>();

/** The run's GitHub reader; GITHUB_TOKEN raises the rate limit and is never printed. */
export function githubFor(ctx: Context): GithubRegistry {
  let client = githubClients.get(ctx);
  if (!client) {
    client = new GithubRegistry({ fetch: verboseFetch(ctx), token: ctx.env.GITHUB_TOKEN });
    githubClients.set(ctx, client);
  }
  return client;
}

/**
 * The source for a reference typed on the command line or a key of kolam.lock. GitHub sources
 * resolve their ref to a commit now; a locked GitHub item follows the ref it was added with.
 */
export async function resolveSource(
  ref: string,
  ctx: Context,
  config: KolamJson,
  locked?: LockedItem,
): Promise<Source> {
  if (!isGithubSource(ref)) return sourceFor(ref, ctx, config);
  const parsed = parseGithubSource(ref);
  if (!parsed) {
    throw new KolamError(
      "E_VALIDATION",
      `${ref} isn't a GitHub source. Use github:<owner>/<repo>/<item>, with @<branch, tag or commit> to pin it.`,
    );
  }
  const pinnedRef = parsed.ref ?? (locked ? parseGithubRegistry(locked.registry)?.ref : undefined);
  const commit = await githubFor(ctx).resolve(parsed.owner, parsed.repo, pinnedRef);
  return {
    id: `github:${parsed.owner}/${parsed.repo}/${parsed.item}`,
    name: parsed.item,
    registry: githubRegistryName(commit),
    github: commit,
  };
}

/** Fetches a source's item: the latest, an exact version, or a GitHub item at another commit. */
export async function loadItem(
  ctx: Context,
  source: Source,
  options: { version?: string; sha?: string } = {},
): Promise<RegistryItem> {
  if (source.github) {
    const commit = options.sha ? { ...source.github, sha: options.sha } : source.github;
    return githubFor(ctx).item(commit, source.name);
  }
  if (!source.config) throw new KolamError("E_REGISTRY", `${source.id} has no registry.`);
  return fetchItem(source.config, source.name, {
    fetch: verboseFetch(ctx),
    ...(options.version ? { version: options.version } : {}),
  });
}

/** Fetches an item someone named; a name the registry doesn't have gets its nearest one. */
async function loadNamed(ctx: Context, source: Source): Promise<RegistryItem> {
  try {
    return await loadItem(ctx, source);
  } catch (error) {
    if (!isKolamError(error) || error.code !== "E_NOT_FOUND" || !source.config) throw error;
    if (/^https?:/.test(source.registry)) throw error;
    const { config } = source;
    const result = await fetchIndex(ctx, {
      name: source.registry,
      url: registryIndexUrl(config),
      config,
    });
    const names = result.ok ? result.index.items.map((item) => item.name) : [];
    const near = nearestName(source.name, names);
    if (!near) throw error;
    const id = source.registry === "kolam" ? near : `${source.registry}/${near}`;
    throw new KolamError("E_NOT_FOUND", `${error.message} Did you mean ${id}?`);
  }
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

/** The sources an item named in another item's `uses` may come from, in the order to try. */
function usedSources(ref: string, parent: Source, ctx: Context, config: KolamJson): Source[] {
  return useCandidates(ref, parent.registry).map((candidate) => {
    if (candidate.from === "kolam") return sourceFor(candidate.name, ctx, config);
    if (candidate.from === "scope") {
      // Never fall back to Kolam Cloud for a scope the project doesn't list.
      if (!config.registries[candidate.scope]) {
        throw new KolamError(
          "E_VALIDATION",
          `${parent.id} needs ${ref}, but ${candidate.scope} isn't in kolam.json registries.`,
          { fields: [{ path: "registries", message: `Add ${candidate.scope}.` }] },
        );
      }
      return sourceFor(`${candidate.scope}/${candidate.name}`, ctx, config);
    }
    if (parent.github) {
      return {
        id: `github:${parent.github.owner}/${parent.github.repo}/${candidate.name}`,
        name: candidate.name,
        registry: parent.registry,
        github: parent.github,
      };
    }
    return sourceFor(`${parent.registry}/${candidate.name}`, ctx, config);
  });
}

/**
 * The registry's version of an installed item when it is newer than the one in the lock. An item
 * the registry no longer has stays as it is.
 */
async function newerVersion(
  ctx: Context,
  source: Source,
  locked: LockedItem,
): Promise<RegistryItem | undefined> {
  try {
    const item = await loadItem(ctx, source);
    const known = semver.valid(item.version) && semver.valid(locked.version);
    return known && semver.gt(item.version, locked.version) ? item : undefined;
  } catch (error) {
    if (isKolamError(error) && error.code === "E_NOT_FOUND") return undefined;
    throw error;
  }
}

/**
 * Fetches the requested items and everything they use, dependencies first, each once. An item
 * they use that is already installed is left out, unless `newerUses` asks for the ones the registry
 * has a newer version of, to merge into the project's copies.
 */
export async function resolveAll(
  ctx: Context,
  config: KolamJson,
  lock: KolamLock,
  refs: string[],
  options: { newerUses?: boolean } = {},
): Promise<Resolved[]> {
  const order: Resolved[] = [];
  const seen = new Set<string>();
  const requestedSources = await Promise.all(
    refs.map((ref) => resolveSource(ref, ctx, config, lock.items[ref])),
  );
  const asked = new Set(requestedSources.map((source) => source.id));

  const visit = async (
    source: Source,
    requested: boolean,
    neededBy?: Resolved["neededBy"],
    loaded?: RegistryItem,
  ) => {
    if (seen.has(source.id)) return;
    seen.add(source.id);
    // An item named on the command line counts as asked for, even when another one uses it.
    const isRequested = requested || asked.has(source.id);
    const item = loaded ?? (await (isRequested ? loadNamed : loadItem)(ctx, source));
    const resolved: Resolved = {
      source,
      item,
      requested: isRequested,
      ...(neededBy && !isRequested ? { neededBy } : {}),
    };
    for (const used of item.uses ?? []) {
      await visitUsed(used, source, { id: source.id, version: item.version });
    }
    order.push(resolved);
  };

  const visitUsed = async (ref: string, parent: Source, neededBy: Resolved["neededBy"]) => {
    const candidates = usedSources(ref, parent, ctx, config);
    if (candidates.some((c) => seen.has(c.id))) return;
    // An installed item keeps the registry it came from.
    const installed = candidates.find((c) => !asked.has(c.id) && lock.items[c.id]);
    if (installed) {
      const newer = options.newerUses
        ? await newerVersion(ctx, installed, lock.items[installed.id] as LockedItem)
        : undefined;
      if (newer) await visit(installed, false, neededBy, newer);
      else seen.add(installed.id);
      return;
    }
    for (const [index, candidate] of candidates.entries()) {
      let item: RegistryItem;
      try {
        item = await loadItem(ctx, candidate);
      } catch (error) {
        if (!isKolamError(error) || error.code !== "E_NOT_FOUND") throw error;
        if (index < candidates.length - 1) continue;
        throw new KolamError(
          "E_NOT_FOUND",
          candidates.length > 1
            ? `${parent.id} uses ${ref}, which neither Kolam nor ${parent.registry} has.`
            : `${parent.id} uses ${ref}, which we couldn't find.`,
        );
      }
      await visit(candidate, false, neededBy, item);
      return;
    }
  };

  for (const source of requestedSources) await visit(source, true);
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
    ctx.out.warn(
      source.registry === "kolam"
        ? `${source.id} has no Radix variant, so its Base UI file was installed.`
        : `${source.id} was only tested on Base UI. Check that it works with Radix in your project.`,
    );
  }
}
