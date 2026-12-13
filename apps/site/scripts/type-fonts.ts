// Copies the font files of the 40 curated fonts from their Fontsource packages into the site, so
// the Type page serves every font from its own origin. Each font gets one stylesheet,
// /type-fonts/<id>.css, whose @font-face rules point at its woff2 files under /type-fonts/<id>/;
// the page adds that stylesheet the first time it shows the font. Runs before Next.js; never
// committed.
import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { curatedFontPackage, curatedFonts } from "@kolamui/tokens";

const siteRoot = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(path.join(siteRoot, "package.json"));

/** Where the stylesheets and font files go, and the path the site serves them under. */
export const typeFontsFolder = path.join(siteRoot, "public/type-fonts");
export const typeFontsPath = "/type-fonts";

/**
 * A Fontsource stylesheet with its files served from `base`: woff2 only (every browser the site
 * supports reads it), and the folder in front of each file name.
 */
export function rewriteStylesheet(css: string, base: string): { css: string; files: string[] } {
  const files: string[] = [];
  const rewritten = css.replace(/src:\s*([^;]+);/g, (_, sources: string) => {
    const woff2 = sources
      .split(/,\s*(?=url\()/)
      .find((source) => /format\(['"]woff2(-variations)?['"]\)/.test(source));
    const file = woff2 ? /url\(\.\/files\/([^)]+)\)/.exec(woff2)?.[1] : undefined;
    if (!woff2 || !file) throw new Error(`No woff2 file in "${sources}"`);
    files.push(file);
    return `src: ${woff2.replace(`./files/${file}`, `${base}/${file}`).trim()};`;
  });
  return { css: rewritten, files };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  await rm(typeFontsFolder, { recursive: true, force: true });
  let count = 0;
  for (const font of curatedFonts) {
    const fontPackage = curatedFontPackage(font);
    const packageFolder = path.dirname(require.resolve(`${fontPackage.package}/package.json`));
    // A variable package's index loads its weight axis; a static one loads each weight it lists.
    const sheets = fontPackage.variable
      ? ["index.css"]
      : fontPackage.imports.map((specifier) => specifier.slice(fontPackage.package.length + 1));
    const target = path.join(typeFontsFolder, font.id);
    await mkdir(target, { recursive: true });
    const parts: string[] = [];
    for (const sheet of sheets) {
      const source = await readFile(path.join(packageFolder, sheet), "utf8");
      const { css, files } = rewriteStylesheet(source, `${typeFontsPath}/${font.id}`);
      parts.push(css);
      for (const file of files) {
        await copyFile(path.join(packageFolder, "files", file), path.join(target, file));
        count += 1;
      }
    }
    await writeFile(path.join(typeFontsFolder, `${font.id}.css`), parts.join("\n"));
  }
  console.log(`✔ ${curatedFonts.length} curated fonts copied for the Type page (${count} files)`);
}
