import { mkdir, readdir, readFile, rm, rmdir, writeFile } from "node:fs/promises";
import path from "node:path";

const lockfiles = [
  "pnpm-lock.yaml",
  "package-lock.json",
  "npm-shrinkwrap.json",
  "yarn.lock",
  "bun.lock",
  "bun.lockb",
];

/** The files at the project's top level a package manager changes when it adds packages. */
export const packageFiles = ["package.json", ...lockfiles];

/**
 * Remembers files as they are, those that don't exist included, and returns a way to put them all
 * back: a run that fails half way leaves the folder as it was. Folders the run made for new files
 * go too, once they are empty.
 */
export async function remember(
  root: string,
  files: Iterable<string>,
): Promise<() => Promise<void>> {
  const before = new Map<string, Buffer | null>();
  for (const file of new Set(files)) {
    before.set(file, await readFile(path.join(root, file)).catch(() => null));
  }
  const folders = new Set<string>();
  for (const [file, content] of before) {
    if (content) continue;
    for (let dir = path.posix.dirname(file); dir !== "."; dir = path.posix.dirname(dir)) {
      if (await readdir(path.join(root, dir)).catch(() => null)) break;
      folders.add(dir);
    }
  }
  return async () => {
    for (const [file, content] of before) {
      const target = path.join(root, file);
      if (content) {
        await mkdir(path.dirname(target), { recursive: true });
        await writeFile(target, content);
      } else {
        await rm(target, { force: true });
      }
    }
    // The deepest first, so a folder is empty by the time its turn comes.
    for (const dir of [...folders].sort((a, b) => b.length - a.length)) {
      await rmdir(path.join(root, dir)).catch(() => {});
    }
  };
}
