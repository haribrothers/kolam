import { hasPhaseShipped, isPhase, type Phase, type PhaseContext } from "@internal/config/flags";

/**
 * Where a build of the site goes. Staging builds every docs page, internal ones included;
 * production builds only released pages and fails on anything not ready for the public.
 */
export type SiteEnvironment = "staging" | "production";

/**
 * Reads KOLAM_SITE_ENV. Today's deployed site is staging, so a build is staging unless it is
 * explicitly a production build.
 */
export function siteEnvironmentFromEnv(
  env: Readonly<Record<string, string | undefined>>,
): SiteEnvironment {
  const raw = env.KOLAM_SITE_ENV?.trim().toLowerCase();
  if (!raw || raw === "staging") return "staging";
  if (raw === "production") return "production";
  throw new Error(`KOLAM_SITE_ENV must be "staging" or "production"; got "${env.KOLAM_SITE_ENV}".`);
}

/**
 * A docs page's release stage, from its `release` frontmatter. `internal` pages are built only on
 * staging; `preview` pages carry a badge and a banner; `stable` is the default.
 */
export const releases = ["internal", "preview", "stable"] as const;
export type Release = (typeof releases)[number];
export const defaultRelease: Release = "stable";

export function isRelease(value: string): value is Release {
  return (releases as readonly string[]).includes(value);
}

/** What decides whether a page is built: its release stage and the phase that ships it, if any. */
export interface PageGate {
  readonly release: Release;
  readonly phase?: Phase | undefined;
}

/**
 * Staging builds every page. Production leaves out internal pages and pages whose phase hasn't
 * shipped.
 */
export function isPageBuilt(
  gate: PageGate,
  environment: SiteEnvironment,
  phaseContext?: PhaseContext,
): boolean {
  if (environment === "staging") return true;
  if (gate.release === "internal") return false;
  if (gate.phase !== undefined && !hasPhaseShipped(gate.phase, phaseContext)) return false;
  return true;
}

/** Reads a `phase` frontmatter value; anything that isn't a phase number is refused. */
export function parsePhase(value: unknown): Phase | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(number) || !isPhase(number)) {
    throw new Error(`"phase" must be a phase number from 0 to 12; got "${String(value)}".`);
  }
  return number;
}
