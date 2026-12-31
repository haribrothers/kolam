import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { phaseContextFromEnv } from "@internal/config/flags";
import { createMDX } from "fumadocs-mdx/next";
import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants.js";
import { siteRedirects } from "./src/lib/redirects.ts";
import { siteEnvironmentFromEnv } from "./src/lib/release.ts";

const repoRoot = fileURLToPath(new URL("../../", import.meta.url));

// Which pages and controls a build shows is fixed when it is built, so the values are inlined.
const siteEnvironment = siteEnvironmentFromEnv(process.env);
const { shippedPhase } = phaseContextFromEnv(process.env);

interface RegistryIndexItem {
  name: string;
  kind?: string;
  meta?: { family?: string; group?: string; preview?: string };
}

/**
 * The items of the registry this build serves (staging or public), from the index the registry
 * build writes just before the site build. Undefined when it hasn't been built.
 */
function registryItems(): RegistryIndexItem[] | undefined {
  const registry = siteEnvironment === "production" ? "r" : "r-staging";
  try {
    const index = JSON.parse(
      readFileSync(new URL(`./public/${registry}/index.json`, import.meta.url), "utf8"),
    ) as { items?: RegistryIndexItem[] };
    return index.items ?? [];
  } catch {
    return undefined;
  }
}

/** Components in the registry; effects are component items too, but have their own gallery. */
function componentCount(): string {
  const items = registryItems();
  if (!items) return "";
  return String(items.filter((item) => item.kind === "component" && !item.meta?.family).length);
}

const config: NextConfig = {
  transpilePackages: ["@internal/ui", "@internal/testing", "@internal/config"],
  outputFileTracingRoot: repoRoot,
  turbopack: { root: repoRoot },
  poweredByHeader: false,
  env: {
    KOLAM_SITE_ENV: siteEnvironment,
    KOLAM_SHIPPED_PHASE: String(shippedPhase),
    KOLAM_COMPONENT_COUNT: componentCount(),
  },
};

/** What the host reads from _redirects and _headers, and the Markdown copies' addresses, for `next dev`. */
const development: NextConfig = {
  async redirects() {
    return siteRedirects(registryItems() ?? []);
  },
  async rewrites() {
    const pages = ["effects", "backgrounds", "interactions", "motion"];
    return [
      { source: "/docs.md", destination: "/llms.mdx/docs/index.md" },
      { source: "/docs/:path*.md", destination: "/llms.mdx/docs/:path*.md" },
      ...pages.map((page) => ({
        source: `/${page}/:name.md`,
        destination: `/llms.mdx/${page}/:name`,
      })),
    ];
  },
  async headers() {
    // Block previews run in a sandbox without an origin, so the site's fonts are open to any.
    return [
      {
        source: "/_next/static/media/:path*",
        headers: [{ key: "Access-Control-Allow-Origin", value: "*" }],
      },
    ];
  },
};

// The collections are declared with the macro API in src/lib/source.ts.
const withMDX = createMDX();

// The built site is a folder of files, and scripts/static-site.ts adds what the host needs to them.
export default (phase: string) =>
  withMDX({
    ...config,
    ...(phase === PHASE_DEVELOPMENT_SERVER ? development : { output: "export" }),
  });
