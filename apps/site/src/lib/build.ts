import { phaseContextFromEnv } from "@internal/config/flags";
import { siteEnvironmentFromEnv } from "./release.ts";

// Both values are inlined when the site is built (next.config.ts), so a deployed build never
// changes what it shows.

/** Staging or production: decides which docs pages this build includes. */
export const siteEnvironment = siteEnvironmentFromEnv({
  KOLAM_SITE_ENV: process.env.KOLAM_SITE_ENV,
});

/** The address this build is served from. */
export const siteUrl =
  siteEnvironment === "production" ? "https://kolamui.com" : "https://staging.kolamui.com";

/** The last shipped phase: decides which site controls this build shows. */
export const phaseContext = phaseContextFromEnv({
  KOLAM_SHIPPED_PHASE: process.env.KOLAM_SHIPPED_PHASE,
});
