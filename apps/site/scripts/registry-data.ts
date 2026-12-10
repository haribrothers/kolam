// Copies the index of the registry this build serves (with the item docs and the theme items
// written next to it) into a module the site imports, so search, llms.txt, the Markdown pages and
// the themes gallery list the same items on every request without reading files at runtime. Runs
// after the registry build, before Next.js.
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isThemeTokens, registryItem } from "@kolamui/schema";
import { freeThemeIds } from "@kolamui/tokens";
import { registryFolder } from "../src/lib/registry-items.ts";
import { siteEnvironmentFromEnv } from "../src/lib/release.ts";
import type { ThemeRecord } from "../src/lib/themes.ts";

const siteRoot = fileURLToPath(new URL("../", import.meta.url));

export const registryDataFile = path.join(siteRoot, ".generated/registry.json");

/**
 * The theme items in a registry folder's `themes/`, in the order `kolam theme list` shows the
 * built-in themes, then any others by name. A registry without themes has none.
 */
export async function readThemeRecords(folder: string): Promise<ThemeRecord[]> {
  let files: string[];
  try {
    files = (await readdir(path.join(folder, "themes"))).filter((file) => file.endsWith(".json"));
  } catch {
    return [];
  }
  const records: ThemeRecord[] = [];
  for (const file of files.sort()) {
    const item = registryItem.parse(
      JSON.parse(await readFile(path.join(folder, "themes", file), "utf8")),
    );
    if (item.kind !== "theme" || !item.tokens || !isThemeTokens(item.tokens)) continue;
    records.push({
      name: item.name,
      title: item.title,
      ...(item.summary ? { summary: item.summary } : {}),
      status: item.status,
      modes: item.modes ?? (item.tokens.dark ? "light+dark" : "light"),
      tokens: {
        ...(item.tokens.light ? { light: item.tokens.light } : {}),
        ...(item.tokens.dark ? { dark: item.tokens.dark } : {}),
      },
    });
  }
  const order = freeThemeIds();
  const rank = (name: string) => (order.includes(name) ? order.indexOf(name) : order.length);
  return records.sort((a, b) => rank(a.name) - rank(b.name) || a.name.localeCompare(b.name));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const folder = path.join(siteRoot, "public", registryFolder(siteEnvironmentFromEnv(process.env)));
  const index = JSON.parse(await readFile(path.join(folder, "index.json"), "utf8")) as {
    items: unknown[];
  };
  const docs: Record<string, string> = {};
  for (const file of await readdir(folder)) {
    if (file.endsWith(".md"))
      docs[file.slice(0, -3)] = await readFile(path.join(folder, file), "utf8");
  }
  const themes = await readThemeRecords(folder);
  await mkdir(path.dirname(registryDataFile), { recursive: true });
  await writeFile(registryDataFile, `${JSON.stringify({ items: index.items, docs, themes })}\n`);
  console.log(
    `✔ ${index.items.length} registry items and ${themes.length} themes recorded for search, llms.txt and the themes gallery`,
  );
}
