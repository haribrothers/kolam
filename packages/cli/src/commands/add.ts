import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { confirm, isCancel } from "@clack/prompts";
import {
  fallsBackToBaseUi,
  fetchItem,
  installedPrimitives,
  integrity,
  KolamError,
  planItemFiles,
  type RegistryConfig,
  resolveRegistry,
  selectPackages,
} from "@kolamui/registry";
import type { KolamJson, KolamLock, RegistryItem } from "@kolamui/schema";
import type { Context } from "../context";
import { readLock, requireConfig, writeLock } from "../project/config";
import { detectProject } from "../project/detect";
import { addCommand, installPackages } from "../project/package-manager";
import { applyUseClient } from "../project/transforms";

export interface AddOptions {
  dryRun?: boolean;
  allowPackages?: boolean;
  prefer?: "yours" | "registry";
}

/** Where an item comes from: Kolam's registry, a scoped registry from kolam.json, or a URL. */
interface Source {
  /** Qualified id: `dialog`, `@acme/card` or the URL. */
  id: string;
  name: string;
  /** `kolam`, `@acme`, or the URL for an item fetched by URL. */
  registry: string;
  config: RegistryConfig;
  /** A registry override used for Kolam items (`--registry` or KOLAM_REGISTRY_URL). */
  override?: string;
}

interface Resolved {
  source: Source;
  item: RegistryItem;
  /** The item the user asked for that pulled this one in, with its version. */
  neededBy?: { id: string; version: string };
  requested: boolean;
}

type FileStatus = "written" | "unchanged" | "kept" | "conflict";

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

/** Works out the registry for an item reference such as `dialog` or `@acme/card`. */
function sourceFor(ref: string, ctx: Context, config: KolamJson): Source {
  if (/^https?:\/\//.test(ref)) {
    const url = new URL(ref);
    const name = path.posix.basename(url.pathname).replace(/\.json$/, "");
    const baseUrl = ref.slice(0, ref.lastIndexOf("/"));
    return {
      id: ref,
      name,
      registry: ref,
      config: { baseUrl, headers: { Accept: "application/json" } },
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
    const headers: Record<string, string> = { Accept: "application/json" };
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
    config: registry,
    ...(override ? { override: registry.baseUrl } : {}),
  };
}

/** A fetch that prints each request URL and its timing under --verbose, never header values. */
function verboseFetch(ctx: Context): typeof fetch {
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
async function resolveAll(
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

function checkStatus(ctx: Context, config: KolamJson, entry: Resolved): void {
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

interface PlannedWrite {
  entry: Resolved;
  path: string;
  content: Buffer;
  status: FileStatus;
}

async function readIfExists(file: string): Promise<Buffer | null> {
  try {
    return await readFile(file);
  } catch {
    return null;
  }
}

/** `kolam add`: installs items and everything they use. */
export async function add(ctx: Context, options: AddOptions, refs: string[]): Promise<unknown> {
  const { cwd, out } = ctx;
  const { config } = await requireConfig(cwd);
  const lock = await readLock(cwd);

  const override = ctx.options.registry ?? ctx.env.KOLAM_REGISTRY_URL;
  if (override)
    out.warn(
      `Using the registry at ${resolveRegistry({ url: ctx.options.registry, env: ctx.env }).baseUrl}`,
    );

  const resolved = await resolveAll(ctx, config, lock, refs);
  for (const entry of resolved) checkStatus(ctx, config, entry);

  // Every file of the run is planned before anything is written.
  const owners = new Map<string, string>();
  for (const [id, locked] of Object.entries(lock.items)) {
    for (const file of Object.keys(locked.files)) owners.set(file, id);
  }
  const writes: PlannedWrite[] = [];
  for (const entry of resolved) {
    const planned = await planItemFiles(entry.item, cwd, config);
    for (const file of planned) {
      const owner = owners.get(file.path);
      if (
        owner &&
        owner !== entry.source.id &&
        lock.items[owner]?.registry !== entry.source.registry
      ) {
        throw new KolamError(
          "E_VALIDATION",
          `${entry.source.id} and ${owner} both write ${file.path}. Set a different aliases.ui for one of them or remove the other first.`,
        );
      }
      const raw = Buffer.from(file.content);
      const content = /\.[cm]?[jt]sx?$/.test(file.path)
        ? Buffer.from(applyUseClient(raw.toString("utf8"), config))
        : raw;
      const onDisk = await readIfExists(path.join(cwd, file.path));
      let status: FileStatus = "written";
      if (onDisk) {
        if (onDisk.equals(content)) status = "unchanged";
        else if (options.prefer === "registry") status = "written";
        else if (options.prefer === "yours") status = "kept";
        else status = "conflict";
      }
      writes.push({ entry, path: file.path, content, status });
    }
  }

  const conflicts = writes.filter((w) => w.status === "conflict");
  if (conflicts.length > 0) {
    throw new KolamError(
      "E_MERGE_UNRESOLVED",
      `${conflicts.length} ${conflicts.length === 1 ? "conflict needs" : "conflicts need"} a choice: ${conflicts.map((c) => c.path).join(", ")}. Run without --yes or pass --prefer=yours|registry.`,
    );
  }

  // npm packages: Kolam's are installed at the end; other registries' need a yes first.
  const project = await detectProject(cwd);
  const pkg = JSON.parse(await readFile(path.join(cwd, "package.json"), "utf8")) as {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };
  const present = (name: string) =>
    Boolean(pkg.dependencies?.[name] ?? pkg.devDependencies?.[name]);
  const packages = new Set<string>();
  for (const entry of resolved) {
    const wanted = selectPackages(entry.item, config).filter((name) => !present(name));
    if (wanted.length === 0) continue;
    if (entry.source.registry !== "kolam" && !options.allowPackages) {
      const message = `${entry.source.id} wants to install npm packages: ${wanted.join(", ")}.`;
      if (ctx.options.yes || !ctx.interactive) {
        throw new KolamError(
          "E_CONFIRM_REQUIRED",
          `${message} Run without --yes to review them, or pass --allow-packages.`,
        );
      }
      const yes = await confirm({
        message: `${message} Install these npm packages?`,
        initialValue: false,
      });
      if (isCancel(yes) || !yes)
        throw new KolamError("E_CONFIRM_REQUIRED", `${message} Nothing was written.`);
    }
    for (const name of wanted) packages.add(name);
  }

  if (options.dryRun) {
    out.line("Dry run. Nothing was written.");
    for (const write of writes)
      out.line(`  ${write.path}  ${write.status === "written" ? "would write" : write.status}`);
    if (packages.size > 0) out.line(`  npm packages: ${[...packages].join(", ")}`);
    return { dryRun: true, items: summary(resolved, writes), packages: [...packages] };
  }

  for (const write of writes) {
    if (write.status !== "written") continue;
    const target = path.join(cwd, write.path);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, write.content);
  }

  for (const entry of resolved) {
    const files = writes.filter((w) => w.entry === entry);
    const primitives = installedPrimitives(entry.item, config);
    lock.items[entry.source.id] = {
      version: entry.item.version,
      registry: entry.source.registry,
      status: entry.item.status,
      ...(primitives ? { primitives } : {}),
      ...(entry.source.override ? { source: entry.source.override } : {}),
      files: Object.fromEntries(files.map((f) => [f.path, integrity(f.content)])),
    };
  }
  await writeLock(cwd, lock);

  if (!out.json) {
    for (const entry of resolved.filter((r) => r.requested)) {
      const count = writes.filter((w) => w.entry === entry).length;
      const deps = resolved.filter((r) => r.neededBy?.id === entry.source.id);
      const plus = deps.length
        ? `, plus ${deps.map((d) => `${d.source.id} (needed by ${entry.source.id} ${entry.item.version})`).join(", ")}`
        : "";
      out.ok(`${entry.source.id} — ${count} ${count === 1 ? "file" : "files"}${plus}`);
    }
  }

  if (!(await installPackages(cwd, project.packageManager, [...packages]))) {
    throw new KolamError(
      "E_VALIDATION",
      `Installing npm packages failed. Your files are written; run: ${addCommand(project.packageManager, [...packages]).join(" ")}`,
    );
  }
  return { items: summary(resolved, writes), packages: [...packages] };
}

function summary(resolved: Resolved[], writes: PlannedWrite[]) {
  return resolved.map((entry) => ({
    name: entry.source.id,
    registry: entry.source.registry,
    version: entry.item.version,
    status: entry.item.status,
    pro: false,
    files: writes.filter((w) => w.entry === entry).map((w) => ({ path: w.path, status: w.status })),
  }));
}
