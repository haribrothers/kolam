import contentJson from "@generated/content.json";
import galleryJson from "@generated/gallery.json";
import initOutputsJson from "@generated/init-output.json";
import motionJson from "@generated/motion.json";
import playgroundJson from "@generated/playground.json";
import registryJson from "@generated/registry.json";
import { registryIndex } from "@kolamui/schema";
import type { BlockFacts, GalleryBlock } from "./gallery.ts";
import type { InitOutputs } from "./init-output.ts";
import type { PlaygroundManifest } from "./playground/manifest.ts";
import type { PresetFacts } from "./preset-page.ts";
import type { RegistryItem } from "./registry-items.ts";
import type { ShowcaseEntry } from "./showcase.ts";
import type { ThemeRecord } from "./themes.ts";

/**
 * Data the site build records before Next.js builds the pages (scripts/init-output.ts,
 * scripts/registry-data.ts, scripts/gallery-data.ts and scripts/content-data.ts), imported so it is part of the build:
 * nothing reads files at runtime.
 */

/** What `kolam init --yes` printed and wrote in a fresh project of each framework. */
export async function readInitOutputs(): Promise<InitOutputs> {
  return initOutputsJson as unknown as InitOutputs;
}

const registry = registryJson as unknown as {
  items: unknown[];
  docs: Record<string, string>;
  themes?: ThemeRecord[];
};

/** The items of the registry this build serves. */
export async function readRegistryItems(): Promise<RegistryItem[]> {
  return registryIndex.parse({ name: "kolam", items: registry.items }).items;
}

/** The item docs the registry build wrote next to an item, if any. */
export function registryItemDocs(name: string): string | undefined {
  return registry.docs[name];
}

/** The free themes of the registry this build serves, in `kolam theme list` order. */
export function readRegistryThemes(): ThemeRecord[] {
  return registry.themes ?? [];
}

/** What the playground offers from the served registry. */
export function readPlaygroundManifest(): PlaygroundManifest {
  return playgroundJson as unknown as PlaygroundManifest;
}

/** The approved showcase entries, by name. */
export function readShowcaseEntries(): ShowcaseEntry[] {
  return (contentJson as unknown as { showcase: ShowcaseEntry[] }).showcase;
}

/** The built-in motion presets of `@kolamui/motion`, by name, in the package's order. */
export function readMotionPresets(): Readonly<Record<string, PresetFacts>> {
  return (motionJson as unknown as { presets: Record<string, PresetFacts> }).presets;
}

/** The gallery examples' registry blocks, with their code as `kolam add` installs it. */
export function readGalleryBlocks(): GalleryBlock[] {
  return (galleryJson as unknown as { blocks: GalleryBlock[] }).blocks;
}

/**
 * The third-party libraries a block installs, with every item it uses counted; none for a name
 * the registry has no block for.
 */
export function blockLibraries(name: string): GalleryBlock["libraries"] {
  return (
    (galleryJson as unknown as { libraries: Record<string, GalleryBlock["libraries"]> }).libraries[
      name
    ] ?? []
  );
}

/** What a gallery block uses, the primitives it works on and its related blocks. */
export function blockFacts(name: string): BlockFacts | undefined {
  return (galleryJson as unknown as { facts: Record<string, BlockFacts> }).facts[name];
}
