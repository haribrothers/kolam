// The packed-tarball scan: finds text that must not ship, after removing the exact strings the
// product itself uses to name the AI tools it supports.
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

/** Reads the allowed strings: one per line, blank lines and lines starting with # left out. */
export async function readAllowedNames(file) {
  const text = await readFile(file, "utf8");
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== "" && !line.startsWith("#"));
}

/** Whether `text` still matches `pattern` once every allowed string is removed from it. */
export function mentionsForbidden(text, pattern, allowed) {
  let rest = text;
  for (const name of allowed) rest = rest.split(name).join("");
  return new RegExp(pattern).test(rest);
}

/** The files under `dir` (relative paths) that mention something the pattern forbids. */
export async function scanDirectory(dir, pattern, allowed) {
  const hits = [];
  for (const entry of await readdir(dir, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const file = path.join(entry.parentPath, entry.name);
    if (mentionsForbidden(await readFile(file, "utf8"), pattern, allowed)) {
      hits.push(path.relative(dir, file));
    }
  }
  return hits.sort();
}

/**
 * Whether a file in a tarball must not ship: a source map, a test or a package's own source. The
 * starter projects the CLI creates apps from have a `src` folder of their own, which is theirs.
 */
export function isStray(file) {
  const own = file.replace(/^(package\/dist\/starters\/[^/]+)\/src\//, "$1/");
  return /\.map$|\/(src|test|tests|__snapshots__)\/|\.test\.|\.spec\./.test(own);
}
