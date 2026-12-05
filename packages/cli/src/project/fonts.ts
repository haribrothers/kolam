import { readFile } from "node:fs/promises";
import path from "node:path";
import type { FontPackage } from "@kolamui/tokens";

/** The packages in package.json (dependencies and devDependencies); empty without one. */
export async function projectPackages(root: string): Promise<Set<string>> {
  try {
    const pkg = JSON.parse(await readFile(path.join(root, "package.json"), "utf8")) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    return new Set([
      ...Object.keys(pkg.dependencies ?? {}),
      ...Object.keys(pkg.devDependencies ?? {}),
    ]);
  } catch {
    return new Set();
  }
}

/** The note for a theme font Kolam has no package for: the person installs and loads it. */
export function unknownFontNote(theme: string, family: string, css: string): string {
  return `${theme} uses the font ${family}, which Kolam can't install. Install it and load it in ${css} yourself.`;
}

/** The note for a font a scoped theme needs and the project doesn't have yet. */
export function missingFontNote(theme: string, font: FontPackage, css: string): string {
  const imports = font.imports.map((specifier) => `@import "${specifier}";`).join(" ");
  return `${theme} uses the font ${font.family}. Install ${font.package} and add ${imports} at the top of ${css}.`;
}
