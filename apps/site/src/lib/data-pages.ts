import type { PhaseContext } from "@internal/config/flags";
import { isSectionShown } from "./motion-pages.ts";
import type { SiteEnvironment } from "./release.ts";

/** The data blocks with a page of their own, at `/blocks/<name>`, as search links them. */
export const dataBlocks = [
  {
    name: "data-table-01",
    title: "Customers data table",
    description:
      "A customers table with search, filters, sorting, row selection, CSV export and a phone layout. Install it with npx kolamui add data-table-01.",
  },
  {
    name: "charts-01",
    title: "Charts",
    description:
      "Number-first chart cards: revenue, active users, KPIs, plan mix and traffic sources. Install it with npx kolamui add charts-01.",
  },
] as const;

export type DataBlockName = (typeof dataBlocks)[number]["name"];

/** The states a block page can show with `?state=`, for reviews and the end-to-end checks. */
export const dataBlockStates = ["loading", "error", "empty", "virtualize"] as const;
export type DataBlockState = (typeof dataBlockStates)[number];

export const dataBlockUrl = (name: DataBlockName) => `/blocks/${name}`;

export function isDataBlock(name: string): name is DataBlockName {
  return dataBlocks.some((block) => block.name === name);
}

export function dataBlockState(value: string | string[] | undefined): DataBlockState | undefined {
  return typeof value === "string" && (dataBlockStates as readonly string[]).includes(value)
    ? (value as DataBlockState)
    : undefined;
}

/**
 * Whether a build serves the data table and charts block pages: always on staging, and on
 * production once phase 3 ships.
 */
export function showsDataPages(environment: SiteEnvironment, context?: PhaseContext): boolean {
  return isSectionShown("data", environment, context);
}
