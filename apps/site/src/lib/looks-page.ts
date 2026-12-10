import type { PhaseContext } from "@internal/config/flags";
import { isSectionShown } from "./motion-pages.ts";
import type { SiteEnvironment } from "./release.ts";

/** Where the looks showcase lives. */
export const looksPageUrl = "/looks";

/** The Looks docs page. */
export const looksDocsUrl = "/docs/looks";

/** The showcase opened on one look: `/looks?look=brutal`. */
export const looksPageFor = (look: string): string => `${looksPageUrl}?look=${look}`;

/**
 * Whether a build serves the looks showcase and links to it from the header: with Motion and
 * Effects, always on staging and on production once phase 3 ships.
 */
export function showsLooksPage(environment: SiteEnvironment, context?: PhaseContext): boolean {
  return isSectionShown("motion", environment, context);
}
