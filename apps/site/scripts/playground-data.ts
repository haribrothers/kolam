// Records what the playground offers from the registry this build serves: the components "Add
// component" lists, the themes, the npm versions a sandbox's package.json names, and whether the
// served registry has every starter component (production leaves the page out until it does).
// Writes each theme's globals.css next to the site's files, and on staging a copy of the staging
// items the browser can read (the staging registry itself needs a token). Runs after the registry
// build, before Next.js; everything it writes is a build output, never committed.
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { registryItem } from "@kolamui/schema";
import { generateThemeBlock, tokens } from "@kolamui/tokens";
import {
  buildPlaygroundManifest,
  type ManifestItem,
  playgroundRegistry,
} from "../src/lib/playground/manifest.ts";
import { packageName, themeStylesheet } from "../src/lib/playground/sandbox.ts";
import { registryFolder } from "../src/lib/registry-items.ts";
import { siteEnvironmentFromEnv } from "../src/lib/release.ts";
import { readThemeRecords } from "./registry-data.ts";

const siteRoot = fileURLToPath(new URL("../", import.meta.url));
const repoRoot = path.resolve(siteRoot, "../..");

export const playgroundDataFile = path.join(siteRoot, ".generated/playground.json");
const publicFolder = path.join(siteRoot, "public/playground");

/** The packages a sandbox can need, beyond what its items name. */
const basePackages = [
  "react",
  "react-dom",
  "@types/react",
  "@types/react-dom",
  "tailwindcss",
  "@tailwindcss/vite",
  "@tailwindcss/browser",
  "vite",
  "@vitejs/plugin-react",
  "@fontsource-variable/geist",
  "@fontsource-variable/geist-mono",
];

/**
 * The workspace catalog's versions as caret ranges, as a project created today would list them:
 * `~19.3.1` becomes `^19.3.1`. TypeScript comes from the root package.
 */
export async function catalogVersions(root: string): Promise<Record<string, string>> {
  const workspace = await readFile(path.join(root, "pnpm-workspace.yaml"), "utf8");
  const versions: Record<string, string> = {};
  let inCatalog = false;
  for (const line of workspace.split("\n")) {
    if (/^catalog:\s*$/.test(line)) {
      inCatalog = true;
      continue;
    }
    if (inCatalog && !line.startsWith("  ")) inCatalog = false;
    const match = inCatalog ? /^\s+"?([^":]+)"?:\s*[~^]?(\S+)\s*$/.exec(line) : null;
    if (match) versions[match[1] as string] = `^${match[2]}`;
  }
  const rootPackage = JSON.parse(await readFile(path.join(root, "package.json"), "utf8")) as {
    devDependencies?: Record<string, string>;
  };
  const typescript = rootPackage.devDependencies?.typescript?.replace(/^[~^]/, "");
  if (typescript) versions.typescript = `^${typescript}`;
  return versions;
}

async function readItems(folder: string) {
  const items = [];
  for (const file of (await readdir(folder)).filter((name) => name.endsWith(".json")).sort()) {
    if (file === "index.json") continue;
    const raw = await readFile(path.join(folder, file), "utf8");
    items.push({ raw, item: registryItem.parse(JSON.parse(raw)) });
  }
  return items;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  try {
    const environment = siteEnvironmentFromEnv(process.env);
    const folder = path.join(siteRoot, "public", registryFolder(environment));
    const items = await readItems(folder);
    const themes = await readThemeRecords(folder);
    const catalog = await catalogVersions(repoRoot);
    const wanted = new Set([
      ...basePackages,
      ...items.flatMap(({ item }) =>
        [...(item.packages ?? []), ...Object.values(item.primitivePackages ?? {}).flat()].map(
          packageName,
        ),
      ),
    ]);
    const versions = Object.fromEntries(
      [...wanted].sort().flatMap((name) => (catalog[name] ? [[name, catalog[name]]] : [])),
    );
    if (catalog.typescript) versions.typescript = catalog.typescript;
    const manifest = buildPlaygroundManifest({
      items: items.map(({ item }): ManifestItem => item),
      servedThemes: themes.map((theme) => theme.name),
      freeThemes: tokens.themes.builtIn.filter((theme) => theme.tier === "free"),
      environment,
      versions,
    });

    await rm(publicFolder, { recursive: true, force: true });
    await mkdir(path.join(publicFolder, "themes"), { recursive: true });
    for (const theme of manifest.themes) {
      // The same theme block `kolam init` writes, after Tailwind's import.
      const block = generateThemeBlock(tokens, { theme: theme.id, style: "flat" });
      await writeFile(path.join(publicFolder, "themes", `${theme.id}.css`), themeStylesheet(block));
    }
    if (environment === "staging") {
      const copy = path.join(siteRoot, "public", playgroundRegistry(environment));
      await mkdir(copy, { recursive: true });
      for (const { raw, item } of items) {
        if (item.kind === "component" || item.kind === "lib") {
          await writeFile(path.join(copy, `${item.name}.json`), raw);
        }
      }
    }
    await mkdir(path.dirname(playgroundDataFile), { recursive: true });
    await writeFile(playgroundDataFile, `${JSON.stringify(manifest)}\n`);
    console.log(
      manifest.available
        ? `✔ playground: ${manifest.components.length} components and ${manifest.themes.length} themes`
        : "✔ playground left out: the served registry lacks a starter component or theme",
    );
  } catch (error) {
    console.error(`✖ ${(error as Error).message}`);
    process.exit(1);
  }
}
