import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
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
