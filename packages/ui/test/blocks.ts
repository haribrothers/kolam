import { readFile } from "node:fs/promises";
import path from "node:path";
import { expect } from "vitest";

/** Checks that a block's item lists every component its files import, and nothing else. */
export async function expectUsesMatchImports(name: string, files: string[], packages: string[]) {
  const read = (file: string) => readFile(path.join("blocks", name, file), "utf8");
  const item = JSON.parse(await read("item.json")) as { uses: string[]; packages?: string[] };
  const imported = new Set<string | undefined>();
  for (const file of files) {
    for (const match of (await read(file)).matchAll(/from "\.\.\/\.\.\/(?:src|lib)\/([a-z-]+)/g)) {
      imported.add(match[1]);
    }
  }
  expect([...imported].sort()).toEqual([...item.uses].sort());
  expect(item.packages ?? []).toEqual(packages);
}
