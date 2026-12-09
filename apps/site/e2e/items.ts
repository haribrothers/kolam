import { readdir, readFile, stat } from "node:fs/promises";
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

/** The effects among them: the items with a family, whose pages are at `/effects/<name>`. */
export async function effectNames(): Promise<string[]> {
  const effects: string[] = [];
  for (const name of await componentNames()) {
    const file = path.join(uiSrc, name, "item.json");
    const item = JSON.parse(await readFile(file, "utf8").catch(() => "{}")) as {
      meta?: { family?: string };
    };
    if (typeof item.meta?.family === "string") effects.push(name);
  }
  return effects;
}

/** The page of a component, or of an effect. */
export async function pagePaths(): Promise<string[]> {
  const effects = new Set(await effectNames());
  return (await componentNames()).map((name) =>
    effects.has(name) ? `/effects/${name}` : `/docs/components/${name}`,
  );
}
