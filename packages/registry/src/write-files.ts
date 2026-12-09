import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { aliasKey, type BuiltFile, type KolamJson, type RegistryItem } from "@kolamui/schema";
import { effectFolder } from "./effect";
import { KolamError } from "./errors";
import { fileBytes } from "./integrity";
import { motionPresetFolder } from "./motion-preset";
import { aliasToDirectory, readTsconfigPaths } from "./project-paths";

export interface PlannedFile {
  /** Where the file goes, relative to the project root, with forward slashes. */
  readonly path: string;
  readonly content: Uint8Array;
}

export interface WrittenFile {
  readonly path: string;
  readonly status: "written";
}

const FORBIDDEN_FOLDERS = new Set([".git", ".kolam", "node_modules"]);

/** The files for the project's primitives: the radix variant replaces the default files. */
export function selectFiles(
  item: RegistryItem,
  config: Pick<KolamJson, "primitives">,
): BuiltFile[] {
  if (config.primitives === "radix" && item.variants?.radix) return item.variants.radix.files;
  return item.files;
}

/**
 * The primitives an item is installed with in this project: the project's, unless the item has no
 * variant for them (a Base UI-only item in a Radix project), in which case Base UI.
 */
export function installedPrimitives(
  item: RegistryItem,
  config: Pick<KolamJson, "primitives">,
): "base-ui" | "radix" | undefined {
  if (!item.primitives) return undefined;
  return item.primitives.includes(config.primitives) ? config.primitives : "base-ui";
}

/** True when the project uses Radix and the item installs its Base UI file instead. */
export function fallsBackToBaseUi(
  item: RegistryItem,
  config: Pick<KolamJson, "primitives">,
): boolean {
  return config.primitives === "radix" && installedPrimitives(item, config) === "base-ui";
}

/** The npm packages an item needs here: its own, plus those of the primitives it is installed with. */
export function selectPackages(
  item: RegistryItem,
  config: Pick<KolamJson, "primitives">,
): string[] {
  const primitive = installedPrimitives(item, config);
  const extra = primitive ? (item.primitivePackages?.[primitive] ?? []) : [];
  return [...new Set([...(item.packages ?? []), ...extra])].sort();
}

/**
 * Plans where each file of an item goes and what it contains after the install transforms
 * that need no project analysis: the primitives variant, the target folder and import aliases.
 * Refuses targets outside the project or inside .git, .kolam or node_modules.
 */
export async function planItemFiles(
  item: RegistryItem,
  projectDir: string,
  config: KolamJson,
): Promise<PlannedFile[]> {
  const root = path.resolve(projectDir);
  return planItemFilesWith(item, root, config, await readTsconfigPaths(root));
}

/**
 * Plans an item's files as `planItemFiles` does, for a project whose tsconfig paths are already
 * known, so nothing is read from disk (a hosted service plans for a default project this way).
 */
export function planItemFilesWith(
  item: RegistryItem,
  projectDir: string,
  config: KolamJson,
  paths: Record<string, string[]>,
): PlannedFile[] {
  const root = path.resolve(projectDir);
  return selectFiles(item, config).map((file) => {
    const directory = targetDirectory(item, file, config, paths);
    const relative = path.posix.normalize(path.posix.join(directory, file.path));
    const absolute = path.resolve(root, relative);
    const fromRoot = path.relative(root, absolute);
    const segments = fromRoot.split(path.sep);
    if (
      fromRoot.startsWith("..") ||
      path.isAbsolute(fromRoot) ||
      segments.some((segment) => FORBIDDEN_FOLDERS.has(segment))
    ) {
      throw new KolamError(
        "E_UNSAFE_ITEM",
        `${item.name} tries to write outside your project (${file.path}). Nothing was written.`,
      );
    }
    const bytes = fileBytes(file.content, file.encoding);
    const content =
      file.encoding === "base64" ? bytes : Buffer.from(rewriteImports(file.content, config));
    return { path: fromRoot.split(path.sep).join("/"), content };
  });
}

/** Writes an item's files into the project. Nothing is written when any file is unsafe. */
export async function writeItemFiles(
  item: RegistryItem,
  projectDir: string,
  config: KolamJson,
): Promise<WrittenFile[]> {
  const planned = await planItemFiles(item, projectDir, config);
  for (const file of planned) {
    const absolute = path.join(projectDir, file.path);
    await mkdir(path.dirname(absolute), { recursive: true });
    await writeFile(absolute, file.content);
  }
  return planned.map((file) => ({ path: file.path, status: "written" }));
}

function targetDirectory(
  item: RegistryItem,
  file: BuiltFile,
  config: KolamJson,
  paths: Record<string, string[]>,
): string {
  const key = aliasKey.safeParse(file.target);
  if (!key.success) {
    throw new KolamError(
      "E_UNSAFE_ITEM",
      `${item.name} has a file with an unknown target (${file.target}). Nothing was written.`,
    );
  }
  const alias = config.aliases[key.data];
  const directory = key.data === "public" ? alias : aliasToDirectory(alias, paths);
  if (item.kind === "block" && key.data === "components") {
    return path.posix.join(directory, "blocks", item.name);
  }
  // A motion preset's files sit together in lib/motion, where `kolam motion new` writes them.
  if (item.kind === "motion-preset" && key.data === "lib") {
    return path.posix.join(directory, motionPresetFolder);
  }
  // An effect's files sit together in lib/effects.
  if (item.kind === "effect" && key.data === "lib") {
    return path.posix.join(directory, effectFolder);
  }
  return directory;
}

const DEFAULT_ALIASES = {
  "@/components/ui/": "ui",
  "@/components/": "components",
  "@/lib/": "lib",
  "@/hooks/": "hooks",
} as const;

/** Rewrites the registry's default import aliases to the project's aliases. */
export function rewriteImports(content: string, config: Pick<KolamJson, "aliases">): string {
  return content.replace(
    /(\bfrom\s+|\bimport\s*\(\s*|\bimport\s+)(["'])(@\/(?:components\/ui|components|lib|hooks)\/)/g,
    (_match, keyword: string, quote: string, prefix: keyof typeof DEFAULT_ALIASES) =>
      `${keyword}${quote}${config.aliases[DEFAULT_ALIASES[prefix]]}/`,
  );
}
