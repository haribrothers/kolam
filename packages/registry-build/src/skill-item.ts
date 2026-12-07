import { cp, mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { RegistryManifest } from "@kolamui/schema";

/**
 * Adds Kolam's agent skill to the registry source project as the `skill` item, at the version of
 * the CLI that ships it. The CLI writes the skill it carries; the registry keeps every version so
 * `kolam update skill` can merge local edits against the version a project installed.
 */
export async function addSkillItem(
  manifest: RegistryManifest,
  skillDir: string,
  cliPackage: string,
  sourceDir: string,
): Promise<RegistryManifest["items"][number]> {
  const { version } = JSON.parse(await readFile(cliPackage, "utf8")) as { version: string };
  const target = path.join(sourceDir, "registry/skill");
  await mkdir(target, { recursive: true });
  await cp(path.join(skillDir, "SKILL.md"), path.join(target, "SKILL.md"));
  await cp(path.join(skillDir, "references"), path.join(target, "references"), {
    recursive: true,
  });
  const item: RegistryManifest["items"][number] = {
    name: "skill",
    kind: "skill",
    version,
    status: "internal",
    title: "Kolam agent skill",
    summary: "Teaches coding agents the kolam CLI, theme tokens, primitives and kolam.json.",
    files: ["registry/skill/**/*.md"],
  };
  manifest.items.push(item);
  return item;
}
