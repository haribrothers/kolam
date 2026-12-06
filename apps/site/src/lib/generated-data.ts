import initOutputsJson from "@generated/init-output.json";
import registryJson from "@generated/registry.json";
import { registryIndex } from "@kolamui/schema";
import type { InitOutputs } from "./init-output.ts";
import type { RegistryItem } from "./registry-items.ts";

/**
 * Data the site build records before Next.js builds the pages (scripts/init-output.ts and
 * scripts/registry-data.ts), imported so it is part of the build: nothing reads files at runtime.
 */

/** What `kolam init --yes` printed and wrote in a fresh project of each framework. */
export async function readInitOutputs(): Promise<InitOutputs> {
  return initOutputsJson as unknown as InitOutputs;
}

const registry = registryJson as unknown as { items: unknown[]; docs: Record<string, string> };

/** The items of the registry this build serves. */
export async function readRegistryItems(): Promise<RegistryItem[]> {
  return registryIndex.parse({ name: "kolam", items: registry.items }).items;
}

/** The item docs the registry build wrote next to an item, if any. */
export function registryItemDocs(name: string): string | undefined {
  return registry.docs[name];
}
