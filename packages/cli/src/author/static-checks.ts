import { readdir } from "node:fs/promises";
import path from "node:path";
import {
  type CheckName,
  type CheckResult,
  checkRegistry,
  directoryFiles,
  resolveRegistry,
  SECRET_FILE,
  sourceKey,
} from "@kolamui/registry";
import type { RegistryItem } from "@kolamui/schema";
import type { Context } from "../context";
import { durationWarning } from "../motion/presets";
import { fetchIndex } from "../registry-index";
import { runHeaders } from "../resolve";
import type { RegistryProject } from "./project";
import { tokenAdvice } from "./suggest";

/** The groups check lines are reported in. */
export type CheckGroup = CheckName | "raw values" | "primitives";

export interface CheckLine {
  group: CheckGroup;
  text: string;
  item?: string;
}

export interface StaticChecks {
  result: CheckResult;
  errors: CheckLine[];
  warnings: CheckLine[];
}

export interface StaticCheckOptions {
  /** `build` reports raw values as warnings; `check` reports them as errors and adds more checks. */
  mode: "build" | "check";
  strictStatus?: boolean;
  /** Build internal items too (staging). */
  staging?: boolean;
}

const PRIMITIVE_IMPORT =
  /\bfrom\s+["']((?:@base-ui\/react|@base-ui-components\/react|radix-ui|@radix-ui\/[\w-]+)[^"']*)["']/;

/**
 * The static checks `kolam build` and `kolam check` share: schema, names, files, secrets, aliases
 * (file targets, imports and `uses`), raw values and status rules. `check` adds imports of Base UI
 * or Radix that should go through the project's UI folder, and secret files next to item files.
 */
export async function staticChecks(
  ctx: Context,
  project: RegistryProject,
  options: StaticCheckOptions,
): Promise<StaticChecks> {
  const result = await checkRegistry(project.raw, directoryFiles(project.root), {
    externalUses: true,
    imports: true,
    ...(options.staging ? { staging: true } : {}),
    ...(options.strictStatus ? { strictStatus: true } : {}),
  });
  const errors: CheckLine[] = result.problems.map((problem) => ({
    group: problem.check,
    text: problem.message,
    ...(problem.item ? { item: problem.item } : {}),
  }));
  const warnings: CheckLine[] = result.warnings.map((warning) => ({
    group: warning.check,
    text: warning.message,
    ...(warning.item ? { item: warning.item } : {}),
  }));
  const manifest = result.manifest;
  if (!manifest) return { result, errors, warnings };

  // `@scope/name` must name this registry's own item or a registry the project lists.
  const own = `@${manifest.name}`;
  const names = new Set(manifest.items.map((item) => item.name));
  for (const item of manifest.items) {
    for (const used of item.uses ?? []) {
      const scoped = /^(@[^/]+)\/(.+)$/.exec(used);
      if (!scoped) continue;
      const [, scope, name] = scoped as unknown as [string, string, string];
      if (scope === own) {
        if (!names.has(name)) {
          errors.push({
            group: "aliases",
            item: item.name,
            text: `${used} isn't an item in this registry.`,
          });
        }
      } else if (!project.config?.registries[scope]) {
        errors.push({
          group: "aliases",
          item: item.name,
          text: `${item.name} uses ${used}, but ${scope} isn't in kolam.json registries.`,
        });
      }
    }
  }

  // Bare names that aren't items here are Kolam's: check them against Kolam's index.
  if (result.externalUses.length > 0) {
    const resolved = resolveRegistry({ url: ctx.options.registry, env: ctx.env });
    const kolam = { ...resolved, headers: { ...resolved.headers, ...runHeaders(ctx) } };
    const index = await fetchIndex(ctx, {
      name: "kolam",
      url: `${kolam.baseUrl}/index.json`,
      config: kolam,
    });
    const external = [...new Set(result.externalUses.map((use) => use.name))];
    if (!index.ok) {
      warnings.push({
        group: "aliases",
        text: `Couldn't reach Kolam's registry to check ${external.join(", ")}.`,
      });
    } else {
      const kolamNames = new Set(index.index.items.map((entry) => entry.name));
      for (const use of result.externalUses) {
        if (kolamNames.has(use.name)) continue;
        errors.push({
          group: "aliases",
          item: use.item,
          text: `${use.item} uses ${use.name}, which isn't an item in this registry or in Kolam.`,
        });
      }
    }
  }

  for (const value of result.rawValues) {
    const built = result.items.find((item) => item.name === value.item);
    const line = sourceLine(built, result, value.item, value.file, value.line);
    const text = `${path.posix.basename(value.file)}:${value.line} uses ${value.text}. ${tokenAdvice(value, line, value.item)}`;
    (options.mode === "check" ? errors : warnings).push({
      group: "raw values",
      item: value.item,
      text,
    });
  }

  // A motion preset's raw durations are warnings in both modes, with the nearest token named.
  for (const found of result.presetDurations) {
    warnings.push({ group: "raw values", item: found.preset, text: durationWarning(found) });
  }

  if (options.mode === "check") {
    for (const item of result.items) {
      for (const { file, key } of taggedFiles(item)) {
        if (file.encoding === "base64") continue;
        const from = result.sources.get(item.name)?.get(key) ?? file.path;
        file.content.split("\n").forEach((text, index) => {
          const found = PRIMITIVE_IMPORT.exec(text);
          if (!found) return;
          errors.push({
            group: "primitives",
            item: item.name,
            text: `${path.posix.basename(from)}:${index + 1} imports ${found[1]} directly. Import Kolam pieces from @/components/ui instead.`,
          });
        });
      }
    }
    for (const file of await secretFilesNear(project.root, result)) {
      if (!errors.some((line) => line.group === "secrets" && line.text.startsWith(file))) {
        errors.push({ group: "secrets", text: `${file} looks like a secret file.` });
      }
    }
  }
  return { result, errors, warnings };
}

/** Every file of an item with its key in `CheckResult.sources`. */
function taggedFiles(item: RegistryItem) {
  return [
    ...item.files.map((file) => ({ file, key: sourceKey(file) })),
    ...Object.entries(item.variants ?? {}).flatMap(([variant, value]) =>
      (value?.files ?? []).map((file) => ({ file, key: sourceKey(file, variant) })),
    ),
  ];
}

function sourceLine(
  item: RegistryItem | undefined,
  result: CheckResult,
  name: string,
  file: string,
  line: number,
): string {
  if (!item) return "";
  const sources = result.sources.get(name);
  for (const { file: built, key } of taggedFiles(item)) {
    if ((sources?.get(key) ?? built.path) === file) {
      return built.content.split("\n")[line - 1] ?? "";
    }
  }
  return "";
}

/**
 * Secret files (env files, private keys) or files holding tokens in the folders an item's files
 * come from, dotfiles included, since a pre-publish check should catch them before a glob does.
 */
async function secretFilesNear(root: string, result: CheckResult): Promise<string[]> {
  const folders = new Set<string>();
  for (const sources of result.sources.values()) {
    for (const source of sources.values()) folders.add(path.posix.dirname(source));
  }
  const found: string[] = [];
  for (const folder of folders) {
    const entries = await readdir(path.join(root, folder), { withFileTypes: true }).catch(() => []);
    for (const entry of entries) {
      if (!entry.isFile()) continue;
      const file = folder === "." ? entry.name : `${folder}/${entry.name}`;
      if (SECRET_FILE.test(file)) found.push(file);
    }
  }
  return found.sort();
}
