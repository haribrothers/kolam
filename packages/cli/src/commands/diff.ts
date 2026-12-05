import { fetchItem, KolamError } from "@kolamui/registry";
import type { KolamJson, KolamLock } from "@kolamui/schema";
import semver from "semver";
import type { Context } from "../context";
import { planInstall, type Resolved } from "../install";
import { readLock, requireConfig } from "../project/config";
import { sourceFor, verboseFetch } from "../resolve";
import { skillItemName } from "./skill";

export interface DiffOptions {
  exitCode?: boolean;
}

export interface Newer {
  id: string;
  installed: string;
  latest: string;
  status: string;
  wasStatus: string | undefined;
  resolved: Resolved;
}

/** Installed items (all, or the named ones) whose registry has a newer version. */
export async function newerItems(
  ctx: Context,
  config: KolamJson,
  lock: KolamLock,
  names: string[],
): Promise<Newer[]> {
  for (const name of names) {
    if (!lock.items[name])
      throw new KolamError("E_NOT_FOUND", `${name} isn't installed in this project.`);
  }
  // The agent skill ships with the CLI and updates with `kolam update skill`, not with the rest.
  const ids =
    names.length > 0 ? names : Object.keys(lock.items).filter((id) => id !== skillItemName);
  const out: Newer[] = [];
  for (const id of ids) {
    const locked = lock.items[id];
    if (!locked) continue;
    const source = sourceFor(id, ctx, config);
    const item = await fetchItem(source.config, source.name, { fetch: verboseFetch(ctx) });
    if (
      semver.valid(item.version) &&
      semver.valid(locked.version) &&
      semver.gt(item.version, locked.version)
    ) {
      out.push({
        id,
        installed: locked.version,
        latest: item.version,
        status: item.status,
        wasStatus: locked.status,
        resolved: { source, item, requested: true },
      });
    }
  }
  return out;
}

const outcomes = {
  yours: (_registry: string) => "only in yours, kept",
  theirs: (registry: string) => `only in ${registry}, will be added`,
  same: () => "same change, nothing to do",
  conflict: () => "changed in both, needs a choice",
} as const;

/** `kolam diff`: what changed upstream, per item or per hunk. Never writes a file. */
export async function diff(ctx: Context, options: DiffOptions, names: string[]): Promise<unknown> {
  const { cwd, out } = ctx;
  const { config } = await requireConfig(cwd);
  const lock = await readLock(cwd);
  const newer = await newerItems(ctx, config, lock, names);

  if (newer.length === 0) {
    if (!out.json) out.line("All installed items are up to date.");
    return { items: [] };
  }
  const items = [];
  for (const entry of newer) {
    const registry =
      entry.resolved.source.registry === "kolam" ? "Kolam" : entry.resolved.source.registry;
    const stable =
      entry.wasStatus === "preview" && entry.status === "stable" ? " · now stable" : "";
    const hunks: { label: string; outcome: string }[] = [];
    if (names.length === 0) {
      if (!out.json) out.line(`${entry.id} ${entry.installed} → ${entry.latest}${stable}`);
    } else {
      const plans = await planInstall(ctx, config, lock, [entry.resolved]);
      for (const plan of plans) {
        const file = plan.path.split("/").pop();
        if (!out.json)
          out.line(`${file} yours ← ${entry.installed} → ${registry} ${entry.latest}${stable}`);
        for (const hunk of plan.hunks ?? []) {
          if (hunk.kind === "unchanged") continue;
          const outcome = outcomes[hunk.kind](registry);
          hunks.push({ label: hunk.label, outcome });
          if (!out.json) {
            if (hunk.kind === "conflict") out.warn(`${hunk.label}: ${outcome}`);
            else out.ok(`${hunk.label}: ${outcome}`);
          }
        }
        if (!plan.hunks && plan.status !== "unchanged" && !out.json) {
          out.ok(
            plan.yours
              ? `${file}: no local edits, will be updated`
              : `${file}: new file, will be added`,
          );
        }
      }
    }
    items.push({
      name: entry.id,
      registry: entry.resolved.source.registry,
      installed: entry.installed,
      latest: entry.latest,
      hunks,
    });
  }
  if (options.exitCode) process.exitCode = 1;
  return { items };
}
