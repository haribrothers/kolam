import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { RegistryIndex, RegistryItem } from "@kolamui/schema";
import type { BuildResult } from "./build";

/**
 * Writes a built registry: `<name>.json` (latest), the immutable `<name>/<version>.json`
 * and `index.json`. The output folder is replaced.
 */
export async function writeRegistry(outDir: string, result: BuildResult): Promise<string[]> {
  await rm(outDir, { recursive: true, force: true });
  await mkdir(outDir, { recursive: true });
  const written: string[] = [];
  const write = async (relative: string, data: unknown) => {
    const file = path.join(outDir, relative);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, `${JSON.stringify(data, null, 2)}\n`);
    written.push(relative.split(path.sep).join("/"));
  };
  for (const item of result.items) {
    await write(`${item.name}.json`, item);
    await write(path.join(item.name, `${item.version}.json`), item);
  }
  await write("index.json", result.index);
  return written;
}

/** One file a build would write, with its contents. */
export interface PlannedOutput {
  /** Relative to the output folder, with forward slashes. */
  readonly path: string;
  readonly content: string;
  /** The item the file belongs to; absent for the index. */
  readonly item?: string;
}

export interface OutputPlan {
  readonly files: PlannedOutput[];
  /** Versions already built with different content: built versions never change. */
  readonly changedVersions: { name: string; version: string }[];
}

const json = (data: unknown) => `${JSON.stringify(data, null, 2)}\n`;

/**
 * Plans the files of a build into an existing output folder: each item's latest file, its
 * immutable versioned file, its markdown docs and the index. A versioned file that already exists
 * with different content is reported instead of planned, so nothing is written over it.
 */
export async function planRegistryOutput(
  outDir: string,
  items: RegistryItem[],
  index: RegistryIndex,
): Promise<OutputPlan> {
  const files: PlannedOutput[] = [];
  const changedVersions: { name: string; version: string }[] = [];
  for (const item of items) {
    const content = json(item);
    const versioned = `${item.name}/${item.version}.json`;
    const existing = await readFile(path.join(outDir, versioned), "utf8").catch(() => undefined);
    if (existing !== undefined && !sameJson(existing, content)) {
      changedVersions.push({ name: item.name, version: item.version });
      continue;
    }
    files.push({ path: `${item.name}.json`, content, item: item.name });
    files.push({ path: versioned, content, item: item.name });
    if (item.docs) files.push({ path: `${item.name}.md`, content: item.docs, item: item.name });
  }
  files.push({ path: "index.json", content: json(index) });
  return { files, changedVersions };
}

function sameJson(a: string, b: string): boolean {
  try {
    return JSON.stringify(JSON.parse(a)) === JSON.stringify(JSON.parse(b));
  } catch {
    return false;
  }
}

/** Writes planned files into the output folder, keeping every other file there. */
export async function writeRegistryOutput(outDir: string, files: PlannedOutput[]): Promise<void> {
  for (const file of files) {
    const target = path.join(outDir, file.path);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, file.content);
  }
}
