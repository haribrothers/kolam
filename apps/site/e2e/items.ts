import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { libraryItemUrl } from "../src/lib/motion-library";

const uiSrc = fileURLToPath(new URL("../../../packages/ui/src/", import.meta.url));

/** Every component folder in the UI package, by registry item name. */
export async function componentNames(): Promise<string[]> {
  const names: string[] = [];
  for (const name of await readdir(uiSrc)) {
    if ((await stat(path.join(uiSrc, name))).isDirectory()) names.push(name);
  }
  return names.sort();
}

/** The motion-library items among them, those with a family, each with its page. */
async function libraryPages(): Promise<Map<string, string>> {
  const effects = new Map<string, string>();
  for (const name of await componentNames()) {
    const file = path.join(uiSrc, name, "item.json");
    const item = JSON.parse(await readFile(file, "utf8").catch(() => "{}")) as {
      meta?: { family?: string };
    };
    if (typeof item.meta?.family === "string")
      effects.set(name, libraryItemUrl(name, item.meta.family));
  }
  return effects;
}

/** The names of the motion-library items, which have pages of their own. */
export async function effectNames(): Promise<string[]> {
  return [...(await libraryPages()).keys()];
}

/** The page of a component, or of a motion-library item. */
export async function pagePaths(): Promise<string[]> {
  const effects = await libraryPages();
  return (await componentNames()).map((name) => effects.get(name) ?? `/docs/components/${name}`);
}
