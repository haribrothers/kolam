// Records the gallery examples (every registry block with a `meta.preview` page) with their files
// as `kolam add` installs them, so a gallery card's Code view shows the same code the CLI writes,
// and the third-party libraries of every block, counting every item it uses, for its "Built on"
// note, and what the block gallery's pages say a block uses. Reads the staging registry, which holds every item, internal ones included. Runs after the
// registry build, before Next.js. Each example's files also go to `public/gallery-code/<name>.json`,
// which a gallery card fetches when its code is first opened or copied, so the page itself doesn't
// carry the code. The block gallery's pages read theirs the same way, for the blocks this build
// serves.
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
import type { BlockCode, BlockFacts, GalleryBlock, GalleryFile } from "../src/lib/gallery.ts";
import { packageName } from "../src/lib/playground/sandbox.ts";
import { registryFolder } from "../src/lib/registry-items.ts";
import { siteEnvironmentFromEnv } from "../src/lib/release.ts";

const siteRoot = fileURLToPath(new URL("../", import.meta.url));
const uiRoot = path.resolve(siteRoot, "../../packages/ui");

export const galleryDataFile = path.join(siteRoot, ".generated/gallery.json");
export const galleryCodeFolder = path.join(siteRoot, "public/gallery-code");

interface BuiltFile {
  path: string;
  content?: string;
  target?: string;
  encoding?: "utf8" | "base64";
}

export interface BuiltItem {
  name: string;
  kind: string;
  title: string;
  summary?: string;
  uses?: string[];
  packages?: string[];
  primitives?: string[];
  primitivePackages?: Record<string, string[]>;
  files?: BuiltFile[];
  variants?: { radix?: { files?: BuiltFile[] } };
  meta?: Record<string, unknown>;
}

/** Whether a file is the block's own `<name>.tsx`, which comes first. */
const isMain = (file: string, name: string) => file === `${name}.tsx` || file === `${name}.ts`;

/** A block's files with their code, its own file first. */
function codeFiles(files: readonly BuiltFile[], name: string): GalleryFile[] {
  return files
    .map((file) =>
      // A photo's bytes are no code: the site serves it where an installed block would.
      file.encoding === "base64"
        ? { path: file.path, code: "", picture: `/${file.path}` }
        : { path: file.path, code: file.content ?? "" },
    )
    .sort(
      (a, b) =>
        Number(isMain(b.path, name)) - Number(isMain(a.path, name)) || a.path.localeCompare(b.path),
    );
}

/** A block's code, with its Radix files when it has a variant of its own for them. */
export function blockCode(item: BuiltItem): BlockCode {
  const radix = item.variants?.radix?.files;
  return {
    files: codeFiles(item.files ?? [], item.name),
    ...(radix ? { radix: codeFiles(radix, item.name) } : {}),
  };
}

/** Whether a block has a page of its own in the block gallery. */
const hasPage = (item: BuiltItem) =>
  item.kind === "block" && item.meta?.preview === `/preview/${item.name}`;

const bothPrimitives = ["base-ui", "radix"] as const;

/**
 * What a block's page says about it beyond the registry index. A block that names no primitives of
 * its own works on those every component it uses works on. A related block that has no page is an
 * error, so "Related" never leads to a 404.
 */
export function blockFacts(item: BuiltItem, items: ReadonlyMap<string, BuiltItem>): BlockFacts {
  const uses = item.uses ?? [];
  const lists = item.primitives
    ? [item.primitives]
    : uses.flatMap((name) => {
        const list = items.get(name)?.primitives;
        return list ? [list] : [];
      });
  const related = Array.isArray(item.meta?.related) ? item.meta.related.map(String) : [];
  for (const name of related) {
    const other = items.get(name);
    if (!other || !hasPage(other)) {
      throw new Error(`${item.name} lists related block ${name}, which doesn't exist.`);
    }
  }
  return {
    uses,
    packages: (item.packages ?? []).map(packageName),
    primitives: bothPrimitives.filter((id) => lists.every((list) => list.includes(id))),
    related: related.filter((name) => name !== item.name),
  };
}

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
  if (hasPage(item)) return undefined;
  const features = Array.isArray(item.meta.features)
    ? item.meta.features.filter((feature): feature is string => typeof feature === "string")
    : [];
  return {
    name: item.name,
    title: item.title,
    summary: item.summary ?? "",
    uses: item.uses ?? [],
    packages: (item.packages ?? []).map(packageName),
    libraries,
    features,
    files: blockCode(item).files,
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
  const facts: Record<string, BlockFacts> = {};
  for (const item of items.values()) {
    if (item.kind !== "block") continue;
    libraries[item.name] = blockLibraries(item.name, items, majors);
    const block = galleryBlock(item, libraries[item.name]);
    if (block) blocks.push(block);
    if (hasPage(item)) facts[item.name] = blockFacts(item, items);
  }
  await mkdir(path.dirname(galleryDataFile), { recursive: true });
  await writeFile(galleryDataFile, `${JSON.stringify({ blocks, libraries, facts })}\n`);
  await rm(galleryCodeFolder, { recursive: true, force: true });
  await mkdir(galleryCodeFolder, { recursive: true });
  for (const block of blocks) {
    await writeFile(
      path.join(galleryCodeFolder, `${block.name}.json`),
      `${JSON.stringify({ files: block.files })}\n`,
    );
  }
  // Internal blocks have pages on staging only, so only there is their code served.
  const served = JSON.parse(
    await readFile(
      path.join(
        siteRoot,
        "public",
        registryFolder(siteEnvironmentFromEnv(process.env)),
        "index.json",
      ),
      "utf8",
    ),
  ) as { items: { name: string }[] };
  const names = new Set(served.items.map((item) => item.name));
  for (const item of [...items.values()].filter((item) => hasPage(item) && names.has(item.name))) {
    await writeFile(
      path.join(galleryCodeFolder, `${item.name}.json`),
      `${JSON.stringify(blockCode(item))}\n`,
    );
  }
  console.log(`✔ ${blocks.length} gallery examples recorded with their code and libraries`);
}
