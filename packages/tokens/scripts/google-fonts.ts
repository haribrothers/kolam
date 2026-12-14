// Refreshes the list of Google Fonts families, each checked against Fontsource: its category,
// scripts, popularity, when it was added, and its Fontsource package if there is one, with the
// static weights to load when that package isn't variable. The CLI installs a family from this
// list without the network and the site's Type page browses it, so it is committed; run this by
// hand to refresh it:
//
//   node scripts/google-fonts.ts
//   node scripts/google-fonts.ts --google <metadata.json> --fontsource <fonts.json>
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { type GoogleFamily, staticWeights } from "../src/google-fonts.ts";

const packageRoot = fileURLToPath(new URL("../", import.meta.url));
const googleMetadataUrl = "https://fonts.google.com/metadata/fonts";
const fontsourceListUrl = "https://api.fontsource.org/v1/fonts";

interface GoogleMetadata {
  familyMetadataList: {
    family: string;
    category: string;
    subsets: string[];
    popularity: number;
    dateAdded: string;
    axes: { tag: string }[];
  }[];
}

interface FontsourceFont {
  id: string;
  family: string;
  variable: boolean;
  weights: number[];
  type: string;
}

const categories: Record<string, GoogleFamily["category"]> = {
  "Sans Serif": "Sans",
  Serif: "Serif",
  Display: "Display",
  Handwriting: "Handwriting",
  Monospace: "Mono",
};

/** A Google subset as a script name: "devanagari" is Devanagari; the -ext and menu subsets drop. */
export function scriptName(subset: string): string | undefined {
  if (subset === "menu" || subset.endsWith("-ext") || subset === "vietnamese") return undefined;
  if (subset === "chinese-simplified") return "Chinese (Simplified)";
  if (subset === "chinese-traditional") return "Chinese (Traditional)";
  if (subset === "chinese-hongkong") return "Chinese (Hong Kong)";
  return subset
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/** Every Google family, by popularity, joined to its Fontsource package by family name. */
export function googleFamilies(
  metadata: GoogleMetadata,
  fontsource: readonly FontsourceFont[],
): GoogleFamily[] {
  const packages = new Map(fontsource.map((font) => [font.family, font]));
  return [...metadata.familyMetadataList]
    .sort((a, b) => a.popularity - b.popularity)
    .map((family): GoogleFamily => {
      const match = packages.get(family.family);
      const scripts = [
        ...new Set(family.subsets.map(scriptName).filter((name) => name !== undefined)),
      ].sort();
      return {
        family: family.family,
        category: categories[family.category] ?? "Display",
        scripts,
        added: family.dateAdded,
        ...(match ? { fontsource: match.id, variable: match.variable } : {}),
        ...(match && !match.variable ? { weights: staticWeights(match.weights) } : {}),
      };
    });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const { values } = parseArgs({
    options: { google: { type: "string" }, fontsource: { type: "string" } },
  });
  const read = async (file: string | undefined, url: string) =>
    file
      ? JSON.parse(await readFile(file, "utf8"))
      : // Google's metadata starts with a line that stops it running as script; JSON follows it.
        JSON.parse((await (await fetch(url)).text()).replace(/^\)\]\}'\s*/, ""));
  const metadata = (await read(values.google, googleMetadataUrl)) as GoogleMetadata;
  const fontsource = (await read(values.fontsource, fontsourceListUrl)) as FontsourceFont[];
  const families = googleFamilies(metadata, fontsource);
  // One family a line, without indentation: the list ships in the package, so it stays small.
  const file = path.join(packageRoot, "google-fonts.json");
  await writeFile(file, `[\n${families.map((family) => JSON.stringify(family)).join(",\n")}\n]\n`);
  const missing = families.filter((family) => !family.fontsource).length;
  console.log(
    `✔ ${families.length} Google families recorded, ${missing} without a Fontsource package`,
  );
}
