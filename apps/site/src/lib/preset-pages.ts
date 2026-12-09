import { tokens } from "@kolamui/tokens";
import { phaseContext, siteEnvironment } from "./build.ts";
import { readMotionPresets } from "./generated-data.ts";
import { showsMotionPages } from "./motion-pages.ts";
import {
  type PresetNavGroup,
  type PresetPageData,
  presetNavGroups,
  presetPages,
} from "./preset-page.ts";

/**
 * The preset pages this build publishes: all 22 where the motion pages show (staging, and
 * production once phase 3 ships), none elsewhere. Built once from the presets recorded before the
 * build (scripts/motion-data.ts).
 */

let pages: PresetPageData[] | undefined;

export function builtPresetPages(): PresetPageData[] {
  if (!showsMotionPages(siteEnvironment, phaseContext)) return [];
  pages ??= presetPages(readMotionPresets(), tokens);
  return pages;
}

export function builtPresetPage(name: string): PresetPageData | undefined {
  return builtPresetPages().find((page) => page.name === name);
}

export function builtPresetNavGroups(): PresetNavGroup[] {
  return presetNavGroups(readMotionPresets());
}
