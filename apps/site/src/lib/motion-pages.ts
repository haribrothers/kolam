import { isPhaseFlagOn, type PhaseContext, type PhaseFlag } from "@internal/config/flags";
import type { SiteEnvironment } from "./release.ts";

/**
 * Sections that staging shows before their phase ships, so they can be reviewed there: the motion
 * presets, the effects, the looks, the icon pages, the data blocks, and the block and template
 * galleries. Production shows them only once their phase ships.
 */
const shownOnStagingFirst: ReadonlySet<PhaseFlag> = new Set([
  "motion",
  "icons",
  "data",
  "blocks",
  "templates",
]);

/** Whether a section held back by a phase flag shows in a build for `environment`. */
export function isSectionShown(
  flag: PhaseFlag,
  environment: SiteEnvironment,
  context?: PhaseContext,
): boolean {
  return (
    isPhaseFlagOn(flag, context) || (environment === "staging" && shownOnStagingFirst.has(flag))
  );
}

/**
 * Whether a build serves the motion and effects pages (`/motion`, every `/motion/<preset>`, the
 * `/motion/playground` redirect, and `/effects`, `/backgrounds` and `/interactions` with every
 * item's page under them) and links to them: always on staging, and on production once phase 3 ships.
 */
export function showsMotionPages(environment: SiteEnvironment, context?: PhaseContext): boolean {
  return isSectionShown("motion", environment, context);
}
