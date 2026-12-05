import { fileURLToPath } from "node:url";
import { phaseContextFromEnv } from "@internal/config/flags";
import { createMDX } from "fumadocs-mdx/next";
import type { NextConfig } from "next";
import { siteEnvironmentFromEnv } from "./src/lib/release.ts";

const repoRoot = fileURLToPath(new URL("../../", import.meta.url));

// Which pages and controls a build shows is fixed when it is built, so the values are inlined.
const siteEnvironment = siteEnvironmentFromEnv(process.env);
const { shippedPhase } = phaseContextFromEnv(process.env);

const config: NextConfig = {
  transpilePackages: ["@internal/ui", "@internal/testing", "@internal/config"],
  outputFileTracingRoot: repoRoot,
  turbopack: { root: repoRoot },
  poweredByHeader: false,
  env: {
    KOLAM_SITE_ENV: siteEnvironment,
    KOLAM_SHIPPED_PHASE: String(shippedPhase),
  },
  async headers() {
    // Staging is never indexed by search engines.
    if (siteEnvironment !== "staging") return [];
    return [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex" }] }];
  },
};

// The collections are declared with the macro API in src/lib/source.ts.
const withMDX = createMDX();

export default withMDX(config);
