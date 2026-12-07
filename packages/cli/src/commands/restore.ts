import { cp, mkdir, rm, stat } from "node:fs/promises";
import path from "node:path";
import { KolamError } from "@kolamui/registry";
import type { Context } from "../context";
import { backupRoot, createBackup, listBackups, readBackup } from "../project/backup";
import { lockFile, readLock, writeLock } from "../project/config";

async function exists(file: string): Promise<boolean> {
  try {
    await stat(file);
    return true;
  } catch {
    return false;
  }
}

/**
 * `kolam restore [timestamp|item]`: puts back the newest backup (or the named one, or only one
 * item's files from its newest backup): changed and deleted files return, files the run created
 * are deleted, and kolam.lock returns to what it was. Restore backs up first, so it can be undone.
 */
export async function restore(ctx: Context, _options: object, args: string[]): Promise<unknown> {
  const { cwd, out } = ctx;
  const [target] = args;
  const backups = await listBackups(cwd);
  const lock = await readLock(cwd);

  let name: string | undefined;
  let item: string | undefined;
  if (!target) name = backups[backups.length - 1];
  else if (backups.includes(target)) name = target;
  else {
    item = target;
    for (const candidate of [...backups].reverse()) {
      const manifest = await readBackup(cwd, candidate);
      const files = new Set([
        ...Object.keys(manifest.lockBefore.items[target]?.files ?? {}),
        ...Object.keys(lock.items[target]?.files ?? {}),
      ]);
      if (
        [...manifest.created, ...manifest.modified, ...manifest.deleted].some((f) => files.has(f))
      ) {
        name = candidate;
        break;
      }
    }
  }
  if (!name) {
    throw new KolamError(
      "E_NOT_FOUND",
      backups.length > 0
        ? `No backup matches ${target ?? ""}. Available: ${backups.join(", ")}`.replace(
            "matches  .",
            "matches.",
          )
        : "There are no backups to restore.",
    );
  }

  const manifest = await readBackup(cwd, name);
  const itemFiles = item
    ? new Set([
        ...Object.keys(manifest.lockBefore.items[item]?.files ?? {}),
        ...Object.keys(lock.items[item]?.files ?? {}),
      ])
    : null;
  const pick = (files: string[]) => (itemFiles ? files.filter((f) => itemFiles.has(f)) : files);
  const putBack = pick([...manifest.modified, ...manifest.deleted]);
  const remove = pick(manifest.created);

  // Back up what is there now, so the restore itself can be undone.
  const present: string[] = [];
  for (const file of putBack) if (await exists(path.join(cwd, file))) present.push(file);
  await createBackup(cwd, {
    created: putBack.filter((file) => !present.includes(file)),
    modified: present,
    deleted: remove,
    lockBefore: structuredClone(lock),
  });

  for (const file of putBack) {
    const from = path.join(cwd, backupRoot, name, file);
    if (!(await exists(from))) continue;
    await mkdir(path.dirname(path.join(cwd, file)), { recursive: true });
    await cp(from, path.join(cwd, file));
    if (!out.json) out.ok(`Restored ${file}`);
  }
  for (const file of remove) {
    await rm(path.join(cwd, file), { force: true });
    if (!out.json) out.ok(`Deleted ${file}`);
  }

  if (item) {
    const before = manifest.lockBefore.items[item];
    if (before) lock.items[item] = before;
    else delete lock.items[item];
    await writeLock(cwd, lock);
  } else if (manifest.created.includes(lockFile)) {
    // The run made kolam.lock, so undoing it leaves none.
    await rm(path.join(cwd, lockFile), { force: true });
  } else {
    await writeLock(cwd, manifest.lockBefore);
  }
  return { backup: name, restored: putBack, deleted: remove };
}
