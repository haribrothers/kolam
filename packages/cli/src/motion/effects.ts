import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import {
  aliasToDirectory,
  checkEffect,
  type EffectInput,
  effectFolder,
  hasDataSlot,
  readTsconfigPaths,
} from "@kolamui/registry";
import type { KolamJson } from "@kolamui/schema";

/** The project folder component effects live in, such as `src/lib/effects`. */
export async function effectsFolder(cwd: string, config: KolamJson): Promise<string> {
  const lib = aliasToDirectory(config.aliases.lib, await readTsconfigPaths(cwd));
  return path.posix.join(lib.replace(/^\.\//, ""), effectFolder);
}

/** The project's effects: every `<name>.ts` in its effects folder, by name. */
export async function readProjectEffects(cwd: string, folder: string): Promise<EffectInput[]> {
  let names: string[];
  try {
    names = (await readdir(path.join(cwd, folder), { withFileTypes: true }))
      .filter((entry) => entry.isFile() && /\.ts$/.test(entry.name))
      .map((entry) => entry.name)
      .filter((name) => !name.endsWith(".d.ts") && !/\.test\.ts$/.test(name));
  } catch {
    return [];
  }
  return Promise.all(
    names.sort().map(async (file) => ({
      name: file.slice(0, -3),
      module: {
        file: `${folder}/${file}`,
        content: await readFile(path.join(cwd, folder, file), "utf8"),
      },
    })),
  );
}

/** Folders that hold no source of the project's own. */
const SKIPPED = new Set(["node_modules", "dist", "build", "out", "coverage", "public"]);
const SOURCE = /\.(?:tsx|jsx|ts|js|mjs)$/;

/**
 * The slots, of those asked for, that some component in the project gives an element: its source
 * files are read from `cwd` down, leaving out dependencies, build output, hidden folders and
 * `skip` (the effects folder, whose own selectors don't count).
 */
export async function slotsInProject(
  cwd: string,
  slots: readonly string[],
  skip: string,
): Promise<Set<string>> {
  const wanted = new Set(slots);
  const found = new Set<string>();
  const walk = async (folder: string): Promise<void> => {
    if (found.size === wanted.size) return;
    let entries: import("node:fs").Dirent[];
    try {
      entries = await readdir(path.join(cwd, folder), { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      if (found.size === wanted.size) return;
      const relative = path.posix.join(folder, entry.name);
      if (entry.isDirectory()) {
        if (entry.name.startsWith(".") || SKIPPED.has(entry.name) || relative === skip) continue;
        await walk(relative);
      } else if (entry.isFile() && SOURCE.test(entry.name)) {
        const source = await readFile(path.join(cwd, relative), "utf8");
        if (!source.includes("data-slot")) continue;
        for (const slot of wanted) {
          if (!found.has(slot) && hasDataSlot(source, slot)) found.add(slot);
        }
      }
    }
  };
  await walk("");
  return found;
}

/** The ! line for an effect whose `data-slot` no component in the project has. */
export function missingSlotWarning(effect: string, slot: string): string {
  return `Effect ${effect} looks for data-slot="${slot}", and no component in this project has it, so it does nothing. Add the component, or take ${effect} out of ThemeProvider.`;
}

export interface EffectChecks {
  effects: string[];
  errors: string[];
  warnings: string[];
}

/**
 * Checks a project's effects: each declares a reduced-motion form, and each `data-slot` one looks
 * for is on some component of the project. An effect with nothing to attach to is a warning: it
 * runs, and does nothing.
 */
export async function checkEffects(
  cwd: string,
  folder: string,
  inputs: EffectInput[],
): Promise<EffectChecks> {
  const reports = inputs.map((input) => checkEffect(input));
  const present = await slotsInProject(
    cwd,
    reports.flatMap((report) => report.targets),
    folder,
  );
  return {
    effects: reports.map((report) => report.name),
    errors: reports.flatMap((report) => report.errors),
    // An effect that looks for several slots, such as glass-refraction on dialogs and Select popups,
    // still does something while one of them is in the project, so it warns only when none is.
    warnings: reports.flatMap((report) =>
      report.targets.some((slot) => present.has(slot))
        ? []
        : report.targets.map((slot) => missingSlotWarning(report.name, slot)),
    ),
  };
}
