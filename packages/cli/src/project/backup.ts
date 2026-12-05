import { cp, mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import type { KolamLock } from "@kolamui/schema";

export const backupRoot = ".kolam/backup";
const keep = 20;

/** What a backup records about the run that made it. */
export interface BackupManifest {
  created: string[];
  modified: string[];
  deleted: string[];
  lockBefore: KolamLock;
}

function timestamp(date = new Date()): string {
  return date.toISOString().replace(/:/g, "-").replace(".", "-").replace("Z", "");
}

async function exists(file: string): Promise<boolean> {
  try {
    await stat(file);
    return true;
  } catch {
    return false;
  }
}

/** Backup folder names, oldest first. */
export async function listBackups(root: string): Promise<string[]> {
  try {
    return (await readdir(path.join(root, backupRoot))).filter((n) => /^\d{4}-/.test(n)).sort();
  } catch {
    return [];
  }
}

/**
 * Copies the files a run is about to change or delete into .kolam/backup/<timestamp>/ with a
 * manifest of what the run creates, changes and deletes and the lock before it. Keeps the newest
 * 20 backups. Returns the folder, relative to the project.
 */
export async function createBackup(root: string, manifest: BackupManifest): Promise<string> {
  const base = path.join(root, backupRoot);
  await mkdir(base, { recursive: true });
  await writeFile(path.join(root, ".kolam/.gitignore"), "*\n");
  let name = timestamp();
  for (let n = 2; await exists(path.join(base, name)); n++) name = `${timestamp()}-${n}`;
  const dir = path.join(base, name);
  await mkdir(dir, { recursive: true });
  for (const file of [...manifest.modified, ...manifest.deleted]) {
    const from = path.join(root, file);
    if (await exists(from)) {
      await mkdir(path.dirname(path.join(dir, file)), { recursive: true });
      await cp(from, path.join(dir, file));
    }
  }
  await writeFile(path.join(dir, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  const all = await listBackups(root);
  for (const old of all.slice(0, Math.max(0, all.length - keep))) {
    await rm(path.join(base, old), { recursive: true, force: true });
  }
  return `${backupRoot}/${name}/`;
}

export async function readBackup(root: string, name: string): Promise<BackupManifest> {
  return JSON.parse(await readFile(path.join(root, backupRoot, name, "manifest.json"), "utf8"));
}
