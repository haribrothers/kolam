#!/usr/bin/env node
// Makes a git checkout of a starter mirror contain exactly the files of a template directory.
// The mirror's `.git` is never touched; committing and pushing is left to the caller.
//
// Usage: node scripts/templates/sync-mirror.mjs <templateDir> <mirrorDir>
// Prints `changed` or `unchanged`.

import { execFileSync } from "node:child_process";
import {
  chmodSync,
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  rmSync,
  statSync,
  symlinkSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const GIT_DIR = ".git";

/**
 * Lists every file and symlink under `root`, as POSIX-style relative paths.
 * A top-level `.git` entry is skipped.
 */
function listEntries(root) {
  const files = new Map();
  const dirs = new Set();

  const walk = (relativeDir) => {
    const absoluteDir = path.join(root, relativeDir);
    for (const entry of readdirSync(absoluteDir, { withFileTypes: true })) {
      if (relativeDir === "" && entry.name === GIT_DIR) continue;
      const relative = relativeDir === "" ? entry.name : `${relativeDir}/${entry.name}`;
      if (entry.isDirectory()) {
        dirs.add(relative);
        walk(relative);
      } else if (entry.isFile() || entry.isSymbolicLink()) {
        files.set(relative, entry.isSymbolicLink() ? "symlink" : "file");
      }
    }
  };

  walk("");
  return { files, dirs };
}

function sameFile(source, target) {
  if (!existsSync(target)) return false;
  const targetStat = lstatSync(target);
  if (!targetStat.isFile()) return false;
  const sourceStat = statSync(source);
  if (sourceStat.size !== targetStat.size || sourceStat.mode !== targetStat.mode) return false;
  return readFileSync(source).equals(readFileSync(target));
}

function copyEntry(source, target, kind) {
  mkdirSync(path.dirname(target), { recursive: true });
  if (kind === "symlink") {
    const link = readlinkSync(source);
    const existing = lstatSync(target, { throwIfNoEntry: false });
    if (existing?.isSymbolicLink() && readlinkSync(target) === link) return;
    if (existing) rmSync(target, { recursive: true, force: true });
    symlinkSync(link, target);
    return;
  }
  if (sameFile(source, target)) return;
  const existing = lstatSync(target, { throwIfNoEntry: false });
  if (existing && !existing.isFile()) rmSync(target, { recursive: true, force: true });
  copyFileSync(source, target);
  chmodSync(target, statSync(source).mode);
}

/**
 * Mirrors `templateDir` into `mirrorDir`: copies every file, deletes files the template no
 * longer has and leaves `mirrorDir/.git` alone.
 *
 * @param {{ templateDir: string, mirrorDir: string }} options
 * @returns {{ changed: boolean }} whether `git status` in the mirror shows any change.
 */
export function syncTemplate({ templateDir, mirrorDir }) {
  const templateRoot = path.resolve(templateDir);
  const mirrorRoot = path.resolve(mirrorDir);

  if (!statSync(templateRoot, { throwIfNoEntry: false })?.isDirectory()) {
    throw new Error(`Template directory not found: ${templateRoot}`);
  }
  if (!existsSync(path.join(mirrorRoot, GIT_DIR))) {
    throw new Error(`Mirror directory is not a git checkout: ${mirrorRoot}`);
  }
  if (templateRoot === mirrorRoot) {
    throw new Error("The template and mirror directories must differ.");
  }

  const template = listEntries(templateRoot);
  const mirror = listEntries(mirrorRoot);

  // Remove files the template doesn't have, and anything whose type differs.
  for (const [relative, kind] of mirror.files) {
    if (template.files.get(relative) !== kind) {
      rmSync(path.join(mirrorRoot, relative), { force: true });
    }
  }
  // Remove directories the template doesn't have, deepest first.
  const staleDirs = [...mirror.dirs]
    .filter((relative) => !template.dirs.has(relative))
    .sort((a, b) => b.length - a.length);
  for (const relative of staleDirs) {
    rmSync(path.join(mirrorRoot, relative), { recursive: true, force: true });
  }

  for (const [relative, kind] of template.files) {
    copyEntry(path.join(templateRoot, relative), path.join(mirrorRoot, relative), kind);
  }

  const status = execFileSync("git", ["status", "--porcelain", "--untracked-files=all"], {
    cwd: mirrorRoot,
    encoding: "utf8",
  });
  return { changed: status.trim() !== "" };
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isCli) {
  const [templateDir, mirrorDir] = process.argv.slice(2);
  if (!templateDir || !mirrorDir) {
    console.error("usage: node scripts/templates/sync-mirror.mjs <templateDir> <mirrorDir>");
    process.exit(1);
  }
  try {
    const { changed } = syncTemplate({ templateDir, mirrorDir });
    console.log(changed ? "changed" : "unchanged");
  } catch (error) {
    console.error(`sync-mirror: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}
