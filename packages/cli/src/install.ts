import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  type Choice,
  type GithubCommit,
  type Hunk,
  installedPrimitives,
  integrity,
  KolamError,
  mergedText,
  planItemFiles,
  type RegistryConfig,
  type Section,
  selectPackages,
  threeWayMerge,
  twoWayConflicts,
} from "@kolamui/registry";
import type { KolamJson, KolamLock, RegistryItem } from "@kolamui/schema";
import type { Context } from "./context";
import { applyIconSettings } from "./icons/settings";
import { applyIllustrationSettings } from "./illustrations/art";
import { createBackup } from "./project/backup";
import { writeLock } from "./project/config";
import { applyReducedMotion, applyUseClient } from "./project/transforms";
import { loadItem } from "./resolve";

/** Where an item comes from and what it is called there. */
export interface Source {
  /** Qualified id: `dialog`, `@acme/card` or a URL. */
  id: string;
  name: string;
  /** `kolam`, `@acme`, `github:<owner>/<repo>[@<ref>]`, or the URL for an item fetched by URL. */
  registry: string;
  /** The registry to fetch from; absent for GitHub sources. */
  config?: RegistryConfig;
  /** For GitHub sources: the repository at the commit the ref resolved to. */
  github?: GithubCommit;
  /** A registry override used for Kolam items (`--registry` or KOLAM_REGISTRY_URL). */
  override?: string;
}

export interface Resolved {
  source: Source;
  item: RegistryItem;
  /** The item that pulled this one in, when the user didn't ask for it. */
  neededBy?: { id: string; version: string };
  requested: boolean;
}

export type FileStatus =
  | "written"
  | "fast-forward"
  | "merged"
  | "kept"
  | "unchanged"
  | "conflict"
  /** A template's page that was already there, left as it is. */
  | "skipped";

/** One file of a run: what is on disk, what the registry has, and what happens to it. */
export interface FilePlan {
  entry: Resolved;
  path: string;
  theirs: Buffer;
  yours: Buffer | null;
  status: FileStatus;
  /** For merged and conflicting text files. */
  hunks?: Hunk[];
  /** Choices for conflict hunks, by hunk index. */
  choices: Map<number, Choice>;
  /** The installed version's file couldn't be fetched, so every difference is a conflict. */
  noBase?: boolean;
  /** The version installed before this run, when there was one. */
  fromVersion?: string;
  /** A page of a template: replaced whole when the person says so, never merged. */
  route?: boolean;
  /** The whole file as the person wrote it in their editor; resolves every conflict in it. */
  manual?: string;
}

const textFile = (file: string) => /\.(?:[cm]?[jt]sx?|css|json|md|mdx|html|svg)$/.test(file);

/** The file contents an item installs here, after every install transform. */
export async function transformedFiles(
  item: RegistryItem,
  cwd: string,
  config: KolamJson,
): Promise<{ path: string; content: Buffer; route?: boolean }[]> {
  const planned = await planItemFiles(item, cwd, config);
  return planned.map((file) => {
    const raw = Buffer.from(file.content);
    return {
      path: file.path,
      ...(file.route ? { route: true } : {}),
      content: /\.[cm]?[jt]sx?$/.test(file.path)
        ? Buffer.from(
            applyIllustrationSettings(
              applyIconSettings(
                applyReducedMotion(applyUseClient(raw.toString("utf8"), config), config),
                config,
              ),
              config,
            ),
          )
        : raw,
    };
  });
}

async function readIfExists(file: string): Promise<Buffer | null> {
  try {
    return await readFile(file);
  } catch {
    return null;
  }
}

function sectionsOf(item: RegistryItem, file: string): Section[] {
  const sections = (item.meta as { sections?: unknown } | undefined)?.sections;
  if (!Array.isArray(sections)) return [];
  return sections.flatMap((s) => {
    const section = s as { label?: unknown; from?: unknown; to?: unknown; file?: unknown };
    if (
      typeof section.label !== "string" ||
      typeof section.from !== "number" ||
      typeof section.to !== "number"
    )
      return [];
    if (typeof section.file === "string" && !file.endsWith(section.file)) return [];
    return [{ label: section.label, from: section.from, to: section.to }];
  });
}

/**
 * Decides what happens to every file of a run: new files are written, unchanged ones skipped,
 * files nobody edited since the installed version fast-forward, and edited files merge three ways
 * against that version. Without it (not installed, or not fetchable) every difference is a conflict.
 * A template's page that is there and differs is skipped, until the person says to replace it.
 */
export async function planInstall(
  ctx: Context,
  config: KolamJson,
  lock: KolamLock,
  resolved: Resolved[],
  options: { configFor?: (entry: Resolved) => KolamJson } = {},
): Promise<FilePlan[]> {
  const plans: FilePlan[] = [];
  const noBaseFrom = new Set<string>();
  for (const entry of resolved) {
    const entryConfig = options.configFor?.(entry) ?? config;
    const locked = lock.items[entry.source.id];
    let baseFiles: Map<string, Buffer> | null = null;
    const loadBase = async () => {
      if (baseFiles || !locked) return baseFiles;
      try {
        const baseItem = await loadItem(
          ctx,
          entry.source,
          locked.ref ? { sha: locked.ref } : { version: locked.version },
        );
        const baseConfig = { ...config, primitives: locked.primitives ?? config.primitives };
        baseFiles = new Map(
          (await transformedFiles(baseItem, ctx.cwd, baseConfig)).map((f) => [f.path, f.content]),
        );
      } catch {
        baseFiles = new Map();
      }
      return baseFiles;
    };

    for (const file of await transformedFiles(entry.item, ctx.cwd, entryConfig)) {
      const yours = await readIfExists(path.join(ctx.cwd, file.path));
      const plan: FilePlan = {
        entry,
        path: file.path,
        theirs: file.content,
        yours,
        status: "written",
        choices: new Map(),
        ...(file.route ? { route: true } : {}),
        ...(locked ? { fromVersion: locked.version } : {}),
      };
      plans.push(plan);
      if (!yours) continue;
      if (yours.equals(file.content)) {
        plan.status = "unchanged";
        continue;
      }
      const lockedHash = locked?.files[file.path];
      if (lockedHash && integrity(yours) === lockedHash) {
        plan.status = "fast-forward";
        continue;
      }
      if (file.route) {
        plan.status = "skipped";
        continue;
      }
      if (!textFile(file.path)) {
        plan.status = "conflict";
        plan.hunks = twoWayConflicts("", "");
        continue;
      }
      const base = (await loadBase())?.get(file.path);
      const baseOk =
        base !== undefined && lockedHash !== undefined && integrity(base) === lockedHash;
      if (!baseOk) {
        plan.noBase = true;
        if (locked) noBaseFrom.add(entry.source.registry);
        plan.hunks = twoWayConflicts(yours.toString("utf8"), file.content.toString("utf8"));
      } else {
        plan.hunks = threeWayMerge(
          base.toString("utf8"),
          yours.toString("utf8"),
          file.content.toString("utf8"),
          sectionsOf(entry.item, file.path),
        );
      }
      const hunks = plan.hunks ?? [];
      const conflicts = hunks.some((h) => h.kind === "conflict");
      const theirsChanged = hunks.some((h) => h.kind === "theirs" || h.kind === "same");
      plan.status = conflicts ? "conflict" : theirsChanged ? "merged" : "kept";
    }
  }
  for (const registry of noBaseFrom) {
    ctx.out.warn(`No base version from ${registry}. Every change is shown as a conflict.`);
  }
  return plans;
}

/** Conflict hunks still without a choice, across the run. */
export function unresolved(plans: FilePlan[]): number {
  return plans.reduce((n, plan) => n + openConflicts(plan), 0);
}

export function openConflicts(plan: FilePlan): number {
  if (plan.manual !== undefined) return 0;
  return (plan.hunks ?? []).filter((h, i) => h.kind === "conflict" && !plan.choices.has(i)).length;
}

/** Applies `--prefer` to every conflict hunk. */
export function preferAll(plans: FilePlan[], prefer: "yours" | "registry"): void {
  for (const plan of plans) {
    (plan.hunks ?? []).forEach((hunk, i) => {
      if (hunk.kind === "conflict") plan.choices.set(i, prefer === "yours" ? "mine" : "theirs");
    });
  }
}

/** The content a plan writes once its conflicts are resolved. */
export function finalContent(plan: FilePlan): Buffer {
  if (plan.manual !== undefined) return Buffer.from(plan.manual);
  if (!plan.hunks || plan.status === "fast-forward" || plan.status === "written")
    return plan.theirs;
  if (!textFile(plan.path)) {
    const choice = plan.choices.get(0);
    return choice === "mine" && plan.yours ? plan.yours : plan.theirs;
  }
  return Buffer.from(mergedText(plan.hunks, plan.choices));
}

export interface CommitResult {
  backup?: string;
  /** Items whose every file was written; only these move in kolam.lock. */
  complete: Resolved[];
  written: FilePlan[];
}

/**
 * Writes every file that can be written (conflicts with a choice for each hunk included), backing
 * up what it replaces first, and moves kolam.lock for items whose files were all written.
 */
export async function commitInstall(
  ctx: Context,
  lock: KolamLock,
  plans: FilePlan[],
  configFor: (entry: Resolved) => KolamJson,
  extra: { modified?: string[]; created?: string[] } = {},
): Promise<CommitResult> {
  const blocked = new Set(plans.filter((p) => openConflicts(p) > 0).map((p) => p.entry));
  const toWrite = plans.filter(
    (p) => !blocked.has(p.entry) && !["unchanged", "kept", "skipped"].includes(p.status),
  );
  const modified = [
    ...toWrite.filter((p) => p.yours).map((p) => p.path),
    ...(extra.modified ?? []),
  ];
  const created = [...toWrite.filter((p) => !p.yours).map((p) => p.path), ...(extra.created ?? [])];
  const lockBefore = structuredClone(lock);

  let backup: string | undefined;
  if (modified.length > 0 || created.length > 0) {
    backup = await createBackup(ctx.cwd, {
      created,
      modified,
      deleted: [],
      lockBefore,
    });
  }
  for (const plan of toWrite) {
    const target = path.join(ctx.cwd, plan.path);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, finalContent(plan));
    if (plan.status === "conflict") plan.status = "merged";
  }

  const entries = [...new Set(plans.map((p) => p.entry))];
  const complete = entries.filter((entry) => !blocked.has(entry));
  for (const entry of complete) {
    const files = plans.filter((p) => p.entry === entry);
    const before = lock.items[entry.source.id]?.files ?? {};
    const primitives = installedPrimitives(entry.item, configFor(entry));
    lock.items[entry.source.id] = {
      version: entry.item.version,
      registry: entry.source.registry,
      status: entry.item.status,
      ...(primitives ? { primitives } : {}),
      ...(entry.source.override ? { source: entry.source.override } : {}),
      ...(entry.source.github
        ? { ref: entry.source.github.sha, pin: entry.source.github.pin }
        : {}),
      ...(entry.item.uses?.length ? { uses: entry.item.uses } : {}),
      ...(selectPackages(entry.item, configFor(entry)).length
        ? { packages: selectPackages(entry.item, configFor(entry)) }
        : {}),
      // The lock keeps the hash of the registry's transformed file, the next merge's base.
      // A skipped page isn't the template's, unless an earlier version of it was installed there.
      files: Object.fromEntries(
        files.flatMap((f) => {
          const hash = f.status === "skipped" ? before[f.path] : integrity(f.theirs);
          return hash ? [[f.path, hash]] : [];
        }),
      ),
    };
  }
  if (complete.length > 0) await writeLock(ctx.cwd, lock);
  return { ...(backup ? { backup } : {}), complete, written: toWrite };
}

/** Deletes files, backing them up first (remove), with any file the run then edits. */
export async function deleteWithBackup(
  ctx: Context,
  lock: KolamLock,
  files: string[],
  modified: string[] = [],
): Promise<string> {
  const backup = await createBackup(ctx.cwd, {
    created: [],
    modified,
    deleted: files,
    lockBefore: structuredClone(lock),
  });
  for (const file of files) await rm(path.join(ctx.cwd, file), { force: true });
  return backup;
}

/** Throws E_MERGE_UNRESOLVED with the run's result attached, for --json. */
export function unresolvedError(count: number, result: unknown): KolamError {
  const error = new KolamError(
    "E_MERGE_UNRESOLVED",
    `${count} ${count === 1 ? "conflict needs" : "conflicts need"} a choice. Run without --yes or pass --prefer=yours|registry.`,
  );
  (error as KolamError & { result?: unknown }).result = result;
  return error;
}
