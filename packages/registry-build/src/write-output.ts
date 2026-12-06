import { rm } from "node:fs/promises";
import { type BuildResult, planRegistryOutput, writeRegistryOutput } from "@kolamui/registry";

/**
 * Replaces a registry folder with a build, file for file as `kolam build` writes it: each item's
 * latest and versioned JSON, its docs as `<name>.md`, and the index.
 */
export async function writeRegistryFolder(outDir: string, result: BuildResult): Promise<void> {
  await rm(outDir, { recursive: true, force: true });
  const plan = await planRegistryOutput(outDir, result.items, result.index);
  await writeRegistryOutput(outDir, plan.files);
}
