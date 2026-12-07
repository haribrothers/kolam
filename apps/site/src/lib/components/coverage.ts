import type { SiteEnvironment } from "../release.ts";

/** One line of `packages/ui/shadcn-coverage.json`. */
export interface CoverageEntry {
  shadcn: string;
  kolam: string;
  /** The item isn't built yet; `phase` builds it. */
  planned?: boolean;
  phase?: number;
}

export interface CoverageRow {
  shadcn: string;
  kolam: string;
  /** The Kolam item's title, when this build has its page. */
  title?: string;
  /** The item is named differently from the shadcn/ui component. */
  renamed: boolean;
  /** Staging only: the phase that builds an item this build has no page for. */
  plannedPhase?: number;
}

export const coverageUrl = "/docs/components/shadcn";

const kebab = (name: string) => name.toLowerCase().replace(/\s+/g, "-");

/**
 * The coverage table of a build: every shadcn/ui component with the Kolam item it maps to.
 * Production lists only the items it has a page for, so nothing unreleased is named; staging
 * also lists the planned ones with their phase.
 */
export function coverageRows(
  entries: readonly CoverageEntry[],
  pages: readonly { name: string; title: string }[],
  environment: SiteEnvironment,
): CoverageRow[] {
  const titles = new Map(pages.map((page) => [page.name, page.title]));
  return entries.flatMap((entry): CoverageRow[] => {
    const title = titles.get(entry.kolam);
    const renamed = entry.kolam !== kebab(entry.shadcn);
    if (title) return [{ shadcn: entry.shadcn, kolam: entry.kolam, title, renamed }];
    if (environment === "production") return [];
    return [
      {
        shadcn: entry.shadcn,
        kolam: entry.kolam,
        renamed,
        ...(entry.phase ? { plannedPhase: entry.phase } : {}),
      },
    ];
  });
}

/** The pages with an index category that no shadcn/ui component maps to: Kolam's extras. */
export function onlyInKolam<T extends { name: string; category?: string | undefined }>(
  entries: readonly CoverageEntry[],
  pages: readonly T[],
): T[] {
  const mapped = new Set(entries.map((entry) => entry.kolam));
  return pages.filter((page) => page.category !== undefined && !mapped.has(page.name));
}

/** The lead under the title: a claim of full coverage only when every row has a page. */
export function coverageLead(rows: readonly CoverageRow[], total: number): string {
  const covered = rows.filter((row) => row.title).length;
  return covered === total
    ? `Every one of the ${total} shadcn/ui components has a Kolam item. Where the name differs, the component index and search find the Kolam item by its shadcn/ui name too.`
    : "Each shadcn/ui component and the Kolam item it maps to. Where the name differs, the component index and search find the Kolam item by its shadcn/ui name too.";
}
