import { readFile } from "node:fs/promises";
import path from "node:path";
import { KolamError } from "@kolamui/registry";
import { type KolamJson, type RegistryManifest, registryManifest } from "@kolamui/schema";
import { readConfig } from "../project/config";

export const manifestFile = "kolam-registry.json";

/** A registry project: its folder, its manifest as written, and its kolam.json when it has one. */
export interface RegistryProject {
  root: string;
  /** kolam-registry.json as parsed JSON, checked later by the build. */
  raw: unknown;
  /** The manifest when it is valid. */
  manifest: RegistryManifest | undefined;
  config: KolamJson | undefined;
}

/** Reads the registry project in a folder; E_VALIDATION when it has no kolam-registry.json. */
export async function loadRegistryProject(root: string): Promise<RegistryProject> {
  let text: string;
  try {
    text = await readFile(path.join(root, manifestFile), "utf8");
  } catch {
    throw new KolamError(
      "E_VALIDATION",
      `There's no ${manifestFile} here. Run npx kolamui registry init to start a registry, or use --cwd.`,
    );
  }
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new KolamError("E_VALIDATION", `${manifestFile} isn't valid JSON.`);
  }
  const parsed = registryManifest.safeParse(raw);
  const loaded = await readConfig(root);
  return {
    root,
    raw,
    manifest: parsed.success ? parsed.data : undefined,
    config: loaded?.config,
  };
}
