import type { PhaseContext } from "@internal/config/flags";
import { isSectionShown } from "./motion-pages.ts";
import type { SiteEnvironment } from "./release.ts";

/** The data blocks, which the block gallery previews with the states below. */
export type DataBlockName = "data-table-01" | "charts-01";

/** The states the data table's preview can show with `?state=`, for reviews and the end-to-end checks. */
export const dataBlockStates = ["loading", "error", "empty", "virtualize"] as const;
export type DataBlockState = (typeof dataBlockStates)[number];

export function dataBlockState(value: string | string[] | undefined): DataBlockState | undefined {
  return typeof value === "string" && (dataBlockStates as readonly string[]).includes(value)
    ? (value as DataBlockState)
    : undefined;
}

/**
 * Whether a build serves the Tables and Charts galleries: always on staging, and on production
 * once phase 3 ships.
 */
export function showsDataPages(environment: SiteEnvironment, context?: PhaseContext): boolean {
  return isSectionShown("data", environment, context);
}
