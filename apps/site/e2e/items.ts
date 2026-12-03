import { readdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const uiSrc = fileURLToPath(new URL("../../../packages/ui/src/", import.meta.url));

/** Every component folder in the UI package, by registry item name. */
export async function componentNames(): Promise<string[]> {
  const names: string[] = [];
  for (const name of await readdir(uiSrc)) {
    if ((await stat(path.join(uiSrc, name))).isDirectory()) names.push(name);
  }
  return names.sort();
}
