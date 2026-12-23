import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  type BuildResult,
  fileBytes,
  planRegistryOutput,
  writeRegistryOutput,
} from "@kolamui/registry";

/**
 * Replaces a registry folder with a build, file for file as `kolam build` writes it: each item's
 * latest and versioned JSON, its docs as `<name>.md`, and the index.
 */
export async function writeRegistryFolder(outDir: string, result: BuildResult): Promise<void> {
  await rm(outDir, { recursive: true, force: true });
  const plan = await planRegistryOutput(outDir, result.items, result.index);
  await writeRegistryOutput(outDir, plan.files);
}

/** Puts the files items install into a project's public folder, such as photos, into the site's. */
export async function writePublicFiles(
  publicDir: string,
  items: BuildResult["items"],
): Promise<void> {
  for (const file of items.flatMap((item) => item.files)) {
    if (file.target !== "public") continue;
    const target = path.join(publicDir, file.path);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, fileBytes(file.content, file.encoding));
  }
}
