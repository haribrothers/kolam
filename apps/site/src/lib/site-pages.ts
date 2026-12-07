import { tokens } from "@kolamui/tokens";
import roadmapJson from "../../content/roadmap.json";
import { phaseContext, siteEnvironment } from "./build.ts";
import { type ChangelogRelease, sortReleases } from "./changelog.ts";
import { readRegistryItems, readRegistryThemes, readShowcaseEntries } from "./generated-data.ts";
import { type RoadmapItem, roadmapSchema } from "./roadmap.ts";
import type { ShowcaseEntry } from "./showcase.ts";
import { changelog } from "./source.ts";
import { type GalleryTheme, galleryThemes, type ThemeRecord } from "./themes.ts";

/**
 * What the changelog, roadmap, themes and showcase pages of this build show, read from the
 * content folder and the served registry when the site is built.
 */

/** Every release, newest first. */
export function changelogReleases(): ChangelogRelease[] {
  return sortReleases(
    changelog.entries.map(({ version, date, title, entries, breaking }) => ({
      version,
      date,
      title,
      entries,
      ...(breaking ? { breaking } : {}),
    })),
  );
}

export function roadmapItems(): RoadmapItem[] {
  return roadmapSchema.parse(roadmapJson).items;
}

/** The approved showcase entries, by name. */
export function showcaseEntries(): ShowcaseEntry[] {
  return readShowcaseEntries();
}

/** The built-in themes' one-line descriptions, by id. */
function themeDescriptions(): Record<string, string> {
  return Object.fromEntries(
    tokens.themes.builtIn.flatMap((theme) =>
      theme.description ? [[theme.id, theme.description]] : [],
    ),
  );
}

/** The gallery's themes and the token values its live samples are drawn with. */
export async function themesGallery(): Promise<{ themes: GalleryTheme[]; records: ThemeRecord[] }> {
  const records = readRegistryThemes();
  const themes = galleryThemes({
    themes: records,
    index: await readRegistryItems(),
    descriptions: themeDescriptions(),
    environment: siteEnvironment,
    phaseContext,
  });
  const live = new Set(themes.filter((theme) => theme.sample.kind === "live").map((t) => t.id));
  return { themes, records: records.filter((record) => live.has(record.name)) };
}
