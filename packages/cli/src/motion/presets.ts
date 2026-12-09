import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import {
  aliasToDirectory,
  checkMotionPreset,
  type MotionPresetDuration,
  type MotionPresetInput,
  motionPresetFolder,
  readTsconfigPaths,
} from "@kolamui/registry";
import type { KolamJson } from "@kolamui/schema";
import { nearestDurationToken } from "../author/suggest";

/** The project folder custom presets live in, such as `src/lib/motion`. */
export async function presetFolder(cwd: string, config: KolamJson): Promise<string> {
  const lib = aliasToDirectory(config.aliases.lib, await readTsconfigPaths(cwd));
  return path.posix.join(lib.replace(/^\.\//, ""), motionPresetFolder);
}

/** The project's own presets: every `<name>.css` and `<name>.ts` in its motion folder, by name. */
export async function readProjectPresets(
  cwd: string,
  folder: string,
): Promise<MotionPresetInput[]> {
  let names: string[];
  try {
    names = (await readdir(path.join(cwd, folder), { withFileTypes: true }))
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name);
  } catch {
    return [];
  }
  const presets = new Map<string, { css?: string; module?: string }>();
  for (const file of names.sort()) {
    const match = /^(.+)\.(css|ts)$/.exec(file);
    if (!match || file.endsWith(".d.ts")) continue;
    const [, name, extension] = match as unknown as [string, string, "css" | "ts"];
    const preset = presets.get(name) ?? {};
    preset[extension === "css" ? "css" : "module"] = `${folder}/${file}`;
    presets.set(name, preset);
  }
  const read = async (file: string) => ({
    file,
    content: await readFile(path.join(cwd, file), "utf8"),
  });
  return Promise.all(
    [...presets].map(async ([name, files]) => ({
      name,
      ...(files.css ? { css: await read(files.css) } : {}),
      ...(files.module ? { module: await read(files.module) } : {}),
    })),
  );
}

/** The ! line for a raw duration in a preset: where it is and the nearest duration token. */
export function durationWarning(found: MotionPresetDuration): string {
  const token = nearestDurationToken(found.ms);
  const advice = token ? `Use --${token}.` : "Use a duration token.";
  return `${path.posix.basename(found.file)}:${found.line} uses ${found.text}. ${advice}`;
}

export interface PresetChecks {
  presets: string[];
  errors: string[];
  warnings: string[];
}

/**
 * Checks presets by the rules every preset follows: a reduced-motion form (in the CSS and in
 * `defineMotionPreset`), no built-in name, and duration tokens instead of raw durations.
 */
export function checkPresets(inputs: MotionPresetInput[]): PresetChecks {
  const reports = inputs.map((input) => checkMotionPreset(input));
  return {
    presets: reports.map((report) => report.name),
    errors: reports.flatMap((report) => report.errors),
    warnings: reports.flatMap((report) => report.durations.map(durationWarning)),
  };
}
