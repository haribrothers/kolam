// Records the gallery examples (every registry block with a `meta.preview` page) with their files
// as `kolam add` installs them, so a gallery card's Code view shows the same code the CLI writes.
// Reads the staging registry, which holds every item, internal ones included. Runs after the
// registry build, before Next.js.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { GalleryBlock } from "../src/lib/gallery.ts";

const siteRoot = fileURLToPath(new URL("../", import.meta.url));

export const galleryDataFile = path.join(siteRoot, ".generated/gallery.json");

interface BuiltItem {
  name: string;
  kind: string;
  title: string;
  summary?: string;
  uses?: string[];
  packages?: string[];
  files?: { path: string; content?: string }[];
  meta?: Record<string, unknown>;
}

/** Whether a file is the block's own `<name>.tsx`, which comes first. */
const isMain = (file: string, name: string) => file === `${name}.tsx` || file === `${name}.ts`;

/** A built registry item as a gallery block, or nothing for an item no gallery shows. */
export function galleryBlock(item: BuiltItem): GalleryBlock | undefined {
  if (item.kind !== "block" || typeof item.meta?.preview !== "string") return undefined;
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
    features,
    files,
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const folder = path.join(siteRoot, "public", "r-staging");
  const index = JSON.parse(await readFile(path.join(folder, "index.json"), "utf8")) as {
    items: { name: string; kind: string }[];
  };
  const blocks: GalleryBlock[] = [];
  for (const entry of index.items.filter((item) => item.kind === "block")) {
    const item = JSON.parse(
      await readFile(path.join(folder, `${entry.name}.json`), "utf8"),
    ) as BuiltItem;
    const block = galleryBlock(item);
    if (block) blocks.push(block);
  }
  await mkdir(path.dirname(galleryDataFile), { recursive: true });
  await writeFile(galleryDataFile, `${JSON.stringify({ blocks })}\n`);
  console.log(`✔ ${blocks.length} gallery examples recorded with their code`);
}
