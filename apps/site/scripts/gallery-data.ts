// Records the gallery examples (every registry block with a `meta.preview` page) with their files
// as `kolam add` installs them, so a gallery card's Code view shows the same code the CLI writes,
// and the third-party libraries of every block, counting every item it uses, for its "Built on"
// note. Reads the staging registry, which holds every item, internal ones included. Runs after the
// registry build, before Next.js. Each example's files also go to `public/gallery-code/<name>.json`,
// which a gallery card fetches when its code is first opened or copied, so the page itself doesn't
// carry the code.
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  type BuiltOnLibrary,
  type ItemPackages,
  librariesFor,
  type PackageMajors,
  packagesThroughUses,
} from "@internal/registry-build/libraries";
import { readPackageMajors } from "@internal/registry-build/library-versions";
import type { GalleryBlock } from "../src/lib/gallery.ts";

const siteRoot = fileURLToPath(new URL("../", import.meta.url));
const uiRoot = path.resolve(siteRoot, "../../packages/ui");

export const galleryDataFile = path.join(siteRoot, ".generated/gallery.json");
export const galleryCodeFolder = path.join(siteRoot, "public/gallery-code");

interface BuiltItem {
  name: string;
  kind: string;
  title: string;
  summary?: string;
  uses?: string[];
  packages?: string[];
  primitivePackages?: Record<string, string[]>;
  files?: { path: string; content?: string }[];
  meta?: Record<string, unknown>;
}

/** Whether a file is the block's own `<name>.tsx`, which comes first. */
const isMain = (file: string, name: string) => file === `${name}.tsx` || file === `${name}.ts`;

/**
 * The third-party libraries a block installs, with every item it uses counted, at any depth, from
 * the built items by name.
 */
export function blockLibraries(
  name: string,
  items: ReadonlyMap<string, ItemPackages>,
  majors: PackageMajors,
): BuiltOnLibrary[] {
  return librariesFor(packagesThroughUses(name, items), majors, name);
}

/** A built registry item as a gallery block, or nothing for an item no gallery shows. */
export function galleryBlock(
  item: BuiltItem,
  libraries: BuiltOnLibrary[] = [],
): GalleryBlock | undefined {
  if (item.kind !== "block" || typeof item.meta?.preview !== "string") return undefined;
  // A block of the block gallery previews on a page of its own, not on a card here.
  if (item.meta.preview === `/preview/${item.name}`) return undefined;
  const features = Array.isArray(item.meta.features)
    ? item.meta.features.filter((feature): feature is string => typeof feature === "string")
    : [];
  const files = (item.files ?? [])
    .map((file) => ({ path: file.path, code: file.content ?? "" }))
    .sort(
      (a, b) =>
        Number(isMain(b.path, item.name)) - Number(isMain(a.path, item.name)) ||
        a.path.localeCompare(b.path),
    );
  return {
    name: item.name,
    title: item.title,
    summary: item.summary ?? "",
    uses: item.uses ?? [],
    packages: item.packages ?? [],
    libraries,
    features,
    files,
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const folder = path.join(siteRoot, "public", "r-staging");
  const index = JSON.parse(await readFile(path.join(folder, "index.json"), "utf8")) as {
    items: { name: string; kind: string }[];
  };
  const items = new Map<string, BuiltItem>();
  for (const entry of index.items.filter((item) =>
    ["component", "lib", "block"].includes(item.kind),
  )) {
    items.set(
      entry.name,
      JSON.parse(await readFile(path.join(folder, `${entry.name}.json`), "utf8")) as BuiltItem,
    );
  }
  const majors = await readPackageMajors(uiRoot);
  const blocks: GalleryBlock[] = [];
  const libraries: Record<string, BuiltOnLibrary[]> = {};
  for (const item of items.values()) {
    if (item.kind !== "block") continue;
    libraries[item.name] = blockLibraries(item.name, items, majors);
    const block = galleryBlock(item, libraries[item.name]);
    if (block) blocks.push(block);
  }
  await mkdir(path.dirname(galleryDataFile), { recursive: true });
  await writeFile(galleryDataFile, `${JSON.stringify({ blocks, libraries })}\n`);
  await rm(galleryCodeFolder, { recursive: true, force: true });
  await mkdir(galleryCodeFolder, { recursive: true });
  for (const block of blocks) {
    await writeFile(
      path.join(galleryCodeFolder, `${block.name}.json`),
      `${JSON.stringify({ files: block.files })}\n`,
    );
  }
  console.log(`✔ ${blocks.length} gallery examples recorded with their code and libraries`);
}
