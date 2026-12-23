import { KolamError } from "@kolamui/registry";
import type { KolamJson, KolamLock } from "@kolamui/schema";
import semver from "semver";
import type { Context } from "../context";
import { planInstall, type Resolved } from "../install";
import { readLock, requireConfig } from "../project/config";
import { githubFor, loadItem, resolveSource } from "../resolve";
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

/** What a GitHub install found upstream when its pin says it can't or didn't move. */
export interface PinNote {
  id: string;
  /** The item name, as people type it. */
  name: string;
  pin: "branch" | "tag" | "commit";
  ref: string;
  sha: string;
  /** The tag now points at a different commit than the one installed. */
  moved: boolean;
  /** The repository's default branch, for commit pins. */
  branch?: string;
}

/**
 * The kolam.lock key for a name as typed: an exact key, or the one installed item from another
 * registry with that name (`data-card` for `@acme/data-card` or `github:acme/acme-ui/data-card`).
 */
export function lockKeyFor(lock: KolamLock, name: string): string {
  if (lock.items[name]) return name;
  const matches = Object.keys(lock.items).filter((key) => key.endsWith(`/${name}`));
  if (matches.length === 1) return matches[0] as string;
  if (matches.length > 1) {
    throw new KolamError(
      "E_VALIDATION",
      `${name} matches ${matches.join(" and ")}. Use the full name.`,
    );
  }
  throw new KolamError("E_NOT_FOUND", `${name} isn't installed in this project.`);
}

const short = (sha: string) => sha.slice(0, 7);

/** Installed items (all, or the named ones) whose registry has a newer version. */
export async function newerItems(
  ctx: Context,
  config: KolamJson,
  lock: KolamLock,
  names: string[],
  notes: PinNote[] = [],
): Promise<Newer[]> {
  // The agent skill ships with the CLI and updates with `kolam update skill`, not with the rest.
  const ids =
    names.length > 0
      ? names.map((name) => lockKeyFor(lock, name))
      : Object.keys(lock.items).filter((id) => id !== skillItemName);
  const out: Newer[] = [];
  for (const id of ids) {
    const locked = lock.items[id];
    if (!locked) continue;
    const source = await resolveSource(id, ctx, config, locked);
    if (source.github && locked.ref) {
      // A GitHub install moves when its ref points at another commit, whatever the version says.
      const { pin, ref, sha } = source.github;
      const moved = sha !== locked.ref;
      if (!moved || pin === "commit") {
        const branch =
          pin === "commit"
            ? await githubFor(ctx).defaultBranch(source.github.owner, source.github.repo)
            : undefined;
        notes.push({
          id,
          name: source.name,
          pin,
          ref,
          sha: locked.ref,
          moved: false,
          ...(branch ? { branch } : {}),
        });
        continue;
      }
      if (pin === "tag") notes.push({ id, name: source.name, pin, ref, sha, moved: true });
      const item = await loadItem(ctx, source);
      const sameVersion = item.version === locked.version;
      out.push({
        id,
        installed: sameVersion ? short(locked.ref) : locked.version,
        latest: sameVersion ? short(sha) : item.version,
        status: item.status,
        wasStatus: locked.status,
        resolved: { source, item, requested: true },
      });
      continue;
    }
    const item = await loadItem(ctx, source);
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

/** Prints what GitHub pins found: moved tags, and items that stay where they are. */
export function printPinNotes(ctx: Context, notes: PinNote[], command: "diff" | "update"): void {
  if (ctx.out.json) return;
  for (const note of notes) {
    if (note.moved) {
      ctx.out.warn(`Tag ${note.ref} now points to a different commit.`);
    } else if (note.pin === "tag") {
      ctx.out.line(
        command === "update"
          ? `No changes upstream at ${note.ref}. Add it again with @<newer tag> to move.`
          : `No changes upstream at ${note.ref}`,
      );
    } else if (note.pin === "commit") {
      ctx.out.line(
        command === "update"
          ? `${note.name} is pinned to commit ${short(note.sha)}. Add it again with @${note.branch ?? "main"} to follow the branch.`
          : `No changes upstream at ${short(note.sha)}`,
      );
    }
  }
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
  const notes: PinNote[] = [];
  const newer = await newerItems(ctx, config, lock, names, notes);
  printPinNotes(ctx, notes, "diff");

  if (newer.length === 0) {
    if (!out.json && notes.length === 0) out.line("All installed items are up to date.");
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
        if (plan.status === "skipped") {
          if (!out.json) out.warn(`${file}: you edited this page, so it is kept unless you say so`);
          continue;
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
