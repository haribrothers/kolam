import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { type RegistryItem, registryItem } from "@kolamui/schema";

/**
 * Every item version the public site has served, one JSON file each. `kolam update` merges a
 * person's own edits against the version they installed, so a published version stays available and
 * never changes. `pnpm registry:versions record` adds to it before a release.
 */
export const publishedDir = fileURLToPath(new URL("../published/", import.meta.url));

/** Item name → version → the item as it was published. */
export type Published = ReadonlyMap<string, ReadonlyMap<string, RegistryItem>>;

/** What describes an item but isn't installed: it can change without a new version. */
const described = ["title", "summary", "status", "docs", "meta"] as const;

/** The part of an item an install writes or reads, which a version stands for. */
function installed(item: RegistryItem): Record<string, unknown> {
  const rest: Record<string, unknown> = { ...item };
  for (const key of described) delete rest[key];
  return rest;
}

/** The same value whatever order its keys are in, so only a real change counts as one. */
function sorted(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sorted);
  if (value === null || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value)
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([key, inner]) => [key, sorted(inner)]),
  );
}

const sameInstall = (a: RegistryItem, b: RegistryItem) =>
  JSON.stringify(sorted(installed(a))) === JSON.stringify(sorted(installed(b)));

const json = (item: RegistryItem) => `${JSON.stringify(item, null, 2)}\n`;

export async function readPublished(dir: string = publishedDir): Promise<Published> {
  const out = new Map<string, Map<string, RegistryItem>>();
  const files = await readdir(dir, { recursive: true }).catch(() => [] as string[]);
  for (const file of files.filter((name) => name.endsWith(".json")).sort()) {
    const item = registryItem.parse(JSON.parse(await readFile(path.join(dir, file), "utf8")));
    const versions = out.get(item.name) ?? new Map<string, RegistryItem>();
    out.set(item.name, versions.set(item.version, item));
  }
  return out;
}

const parts = (version: string) => version.split(/[.-]/).slice(0, 3).map(Number);

/** Whether version `a` comes before version `b`, by their three numbers. */
function before(a: string, b: string): boolean {
  const [left, right] = [parts(a), parts(b)];
  const at = left.findIndex((part, i) => part !== right[i]);
  return at !== -1 && (left[at] ?? 0) < (right[at] ?? 0);
}

export interface VersionProblem {
  name: string;
  version: string;
  message: string;
}

/**
 * Items people who have them would never be offered: changed since their version was published, or
 * numbered below one that was. The agent skill is left out, as it takes the version of the CLI.
 */
export function versionProblems(
  items: readonly RegistryItem[],
  published: Published,
): VersionProblem[] {
  const problems: VersionProblem[] = [];
  for (const item of items) {
    if (item.kind === "skill") continue;
    const { name, version } = item;
    const versions = published.get(name);
    if (!versions) continue;
    const same = versions.get(version);
    const newer = [...versions.keys()].find((other) => before(version, other));
    if (newer) {
      problems.push({ name, version, message: `${name} ${version} is older than its ${newer}.` });
    } else if (same && !sameInstall(same, item)) {
      const message = `${name} ${version} is already published with different content.`;
      problems.push({ name, version, message });
    }
  }
  return problems;
}

/** The items whose version hasn't been recorded yet. */
export function unrecorded(items: readonly RegistryItem[], published: Published): RegistryItem[] {
  return items.filter((item) => !published.get(item.name)?.has(item.version));
}

/** Records items as published, without the docs and the search data an install never reads. */
export async function recordPublished(
  items: readonly RegistryItem[],
  dir: string = publishedDir,
): Promise<void> {
  for (const { docs: _docs, meta: _meta, ...item } of items) {
    await mkdir(path.join(dir, item.name), { recursive: true });
    await writeFile(path.join(dir, item.name, `${item.version}.json`), json(item), { flag: "wx" });
  }
}

/** Adds every earlier published version of a build's items to its folder, beside the newest. */
export async function writeEarlierVersions(
  outDir: string,
  items: readonly RegistryItem[],
  published: Published,
): Promise<number> {
  let written = 0;
  for (const { name, version } of items) {
    for (const [other, item] of published.get(name) ?? []) {
      if (other === version) continue;
      await writeFile(path.join(outDir, name, `${other}.json`), json(item));
      written++;
    }
  }
  return written;
}
