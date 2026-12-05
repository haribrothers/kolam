import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { type RegistryItem, registryItem } from "@kolamui/schema";
import { builtInThemeFiles, type ThemeFile } from "@kolamui/tokens";

/** A built-in theme as a registry item of kind `theme`: its colour values per mode and its seed. */
export function themeItem(theme: ThemeFile): RegistryItem {
  const values = (mode: "light" | "dark" | "contrast") => {
    const out: Record<string, string> = {};
    for (const [name, entry] of Object.entries(theme.tokens)) {
      const value = entry[mode]?.value;
      if (value) out[name] = value;
    }
    return Object.keys(out).length > 0 ? out : undefined;
  };
  const light = values("light");
  const dark = values("dark");
  const contrast = values("contrast");
  return registryItem.parse({
    name: theme.id,
    kind: "theme",
    version: "0.1.0",
    title: theme.name,
    summary: `The ${theme.name} theme.`,
    status: "internal",
    files: [],
    modes: theme.modes,
    seed: theme.seed,
    tokens: {
      light: light ?? dark,
      ...(dark && light ? { dark } : {}),
      ...(contrast ? { contrast } : {}),
    },
  });
}

/**
 * Writes `<dir>/<id>.json` for every free built-in theme and returns the ids. Public builds leave
 * out internal themes, as they do internal items.
 */
export async function writeThemeItems(
  dir: string,
  options: { staging?: boolean } = {},
): Promise<string[]> {
  await mkdir(dir, { recursive: true });
  const ids: string[] = [];
  for (const theme of Object.values(builtInThemeFiles)) {
    const item = themeItem(theme);
    if (item.status === "internal" && !options.staging) continue;
    await writeFile(path.join(dir, `${theme.id}.json`), `${JSON.stringify(item, null, 2)}\n`);
    ids.push(theme.id);
  }
  return ids;
}
