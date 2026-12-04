import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { confirm, isCancel } from "@clack/prompts";
import { integrity, KolamError } from "@kolamui/registry";
import type { Context } from "../context";
import { deleteWithBackup } from "../install";
import { readLock, requireConfig, writeLock } from "../project/config";

export interface RemoveOptions {
  dryRun?: boolean;
}

async function readIfExists(file: string): Promise<Buffer | null> {
  try {
    return await readFile(file);
  } catch {
    return null;
  }
}

/** Source files outside the removed ones that import any of them, by module path. */
async function importersOf(root: string, removed: string[]): Promise<string[]> {
  const stems = removed.map((file) => path.basename(file).replace(/\.[^.]+$/, ""));
  const found: string[] = [];
  const walk = async (dir: string): Promise<void> => {
    let entries: import("node:fs").Dirent[];
    try {
      entries = await readdir(path.join(root, dir), { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
      const relative = path.posix.join(dir, entry.name);
      if (entry.isDirectory()) await walk(relative);
      else if (/\.[cm]?[jt]sx?$/.test(entry.name) && !removed.includes(relative)) {
        const text = await readFile(path.join(root, relative), "utf8");
        if (stems.some((stem) => new RegExp(`from\\s+["'][^"']*/${stem}["']`).test(text)))
          found.push(relative);
      }
    }
  };
  for (const dir of ["src", "app", "components", "lib", "pages"]) {
    if (await stat(path.join(root, dir)).catch(() => null)) await walk(dir);
  }
  return found;
}

/** `kolam remove`: backs up and deletes an item's files, unless another installed item uses it. */
export async function remove(
  ctx: Context,
  options: RemoveOptions,
  ids: string[],
): Promise<unknown> {
  const { cwd, out } = ctx;
  await requireConfig(cwd);
  const lock = await readLock(cwd);
  for (const id of ids) {
    if (!lock.items[id])
      throw new KolamError("E_NOT_FOUND", `${id} isn't installed in this project.`);
    const user = Object.entries(lock.items).find(
      ([other, locked]) => !ids.includes(other) && locked.uses?.includes(id),
    );
    if (user) {
      throw new KolamError(
        "E_ITEM_IN_USE",
        `${id} is used by ${user[0]}. Remove ${user[0]} first, or keep ${id}.`,
      );
    }
  }

  const files: { path: string; edited: boolean }[] = [];
  for (const id of ids) {
    for (const [file, hash] of Object.entries(lock.items[id]?.files ?? {})) {
      const onDisk = await readIfExists(path.join(cwd, file));
      if (onDisk) files.push({ path: file, edited: integrity(onDisk) !== hash });
    }
  }
  if (!out.json) {
    for (const file of files) out.line(`  ${file.path}${file.edited ? "  edited" : ""}`);
  }
  const importers = await importersOf(
    cwd,
    files.map((f) => f.path),
  );
  if (importers.length > 0)
    out.warn(`These files still import what you're removing: ${importers.join(", ")}`);

  if (options.dryRun) {
    if (!out.json) out.line("Dry run. Nothing was deleted.");
    return { dryRun: true, files };
  }
  const label = ids.join(", ");
  const question = `Remove ${label} and delete ${files.length} ${files.length === 1 ? "file" : "files"}?`;
  if (!ctx.options.yes) {
    if (!ctx.interactive) {
      throw new KolamError("E_VALIDATION", `${question} Pass --yes to remove without asking.`, {
        fields: [{ path: "yes", message: "Pass --yes." }],
      });
    }
    const yes = await confirm({ message: question, initialValue: false });
    if (isCancel(yes) || !yes) return { removed: [] };
  }

  const backup = await deleteWithBackup(
    ctx,
    lock,
    files.map((f) => f.path),
  );
  const released = new Set(ids.flatMap((id) => lock.items[id]?.packages ?? []));
  for (const id of ids) delete lock.items[id];
  for (const locked of Object.values(lock.items))
    for (const pkg of locked.packages ?? []) released.delete(pkg);
  await writeLock(cwd, lock);
  if (!out.json) {
    out.ok(`Removed ${label} · undo with kolam restore`);
    if (released.size > 0) out.line(`No longer needed by Kolam items: ${[...released].join(", ")}`);
  }
  return { removed: ids, files, backup, unusedPackages: [...released] };
}
