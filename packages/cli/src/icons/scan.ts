import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { kebabName } from "@kolamui/icons/data";

// `<Icon name="calendar"`, `<Icon size="sm" name={"calendar"}`.
const iconElement = /<Icon\b[^>]*?\bname=\{?["'`]([a-z0-9]+(?:-[a-z0-9]+)*)["'`]\}?/g;
// `import { Calendar, MapPin as Pin } from "@kolamui/icons"`.
const namedImport = /import\s*\{([^}]*)\}\s*from\s*["']@kolamui\/icons["']/g;

const notIcons = new Set([
  "Icon",
  "IconProvider",
  "createIcon",
  "createCustomPack",
  "namedIcon",
  "lucideDrawing",
  "resolveIcon",
  "resetIconWarnings",
  "useIconSettings",
  "iconNames",
  "iconPacks",
  "iconSizes",
]);

/** The icon names a source file asks for. */
export function iconNamesIn(source: string): Set<string> {
  const names = new Set<string>();
  for (const match of source.matchAll(iconElement)) names.add(match[1] as string);
  for (const match of source.matchAll(namedImport)) {
    for (const specifier of (match[1] as string).split(",")) {
      // A type such as `type IconMap` draws nothing.
      if (/^type\s/.test(specifier.trim())) continue;
      const imported = specifier.trim().split(/\s+as\s+/)[0];
      if (!imported || notIcons.has(imported) || !/^[A-Z]/.test(imported)) continue;
      if (/Props$/.test(imported)) continue;
      names.add(kebabName(imported));
    }
  }
  return names;
}

const skipped = new Set([
  "node_modules",
  ".git",
  ".kolam",
  ".next",
  ".turbo",
  ".vercel",
  ".open-next",
  "dist",
  "build",
  "out",
  "coverage",
]);
const sourceFile = /\.(?:[cm]?[jt]sx?|mdx)$/;

/**
 * Every icon name the project's source asks for, from every script and MDX file outside
 * node_modules and build output.
 */
export async function iconNamesInProject(root: string): Promise<Set<string>> {
  const names = new Set<string>();
  async function walk(dir: string): Promise<void> {
    let entries: import("node:fs").Dirent[];
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (!skipped.has(entry.name) && !entry.name.startsWith(".")) {
          await walk(path.join(dir, entry.name));
        }
      } else if (sourceFile.test(entry.name)) {
        const text = await readFile(path.join(dir, entry.name), "utf8");
        for (const name of iconNamesIn(text)) names.add(name);
      }
    }
  }
  await walk(root);
  return names;
}
