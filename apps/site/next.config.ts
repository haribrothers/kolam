import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { phaseContextFromEnv } from "@internal/config/flags";
import { createMDX } from "fumadocs-mdx/next";
import type { NextConfig } from "next";
import { blockRedirects } from "./src/lib/block-redirects.ts";
import { movedLibraryPages, movedPlaygrounds } from "./src/lib/motion-library.ts";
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
  async redirects() {
    // Pages that moved or took a new name, and their Markdown copies. The query string is kept.
    const moved = Object.entries(movedLibraryPages).flatMap(([source, destination]) => [
      { source, destination, permanent: true },
      { source: `${source}.md`, destination: `${destination}.md`, permanent: true },
    ]);
    const playgrounds = Object.entries(movedPlaygrounds).map(([source, destination]) => ({
      source,
      destination,
      permanent: true,
    }));
    return [...moved, ...playgrounds, ...blockRedirects(registryItems() ?? [])];
  },
  async rewrites() {
    // Every docs page as Markdown: /docs.md and /docs/<slug>.md, every effect, background and
    // interaction page as /effects/<name>.md and so on, and every preset page as
    // /motion/<preset>.md.
    return [
      { source: "/docs.md", destination: "/llms.mdx/docs" },
      { source: "/docs/:path*.md", destination: "/llms.mdx/docs/:path*" },
      { source: "/effects/:name.md", destination: "/llms.mdx/effects/:name" },
      { source: "/backgrounds/:name.md", destination: "/llms.mdx/backgrounds/:name" },
      { source: "/interactions/:name.md", destination: "/llms.mdx/interactions/:name" },
      { source: "/motion/:preset.md", destination: "/llms.mdx/motion/:preset" },
    ];
  },
  async headers() {
    // Block previews run in a sandbox without an origin, so the site's fonts are open to any.
    // Deployed, public/_headers does the same for the files the Worker never sees.
    const fonts = {
      source: "/_next/static/media/:path*",
      headers: [{ key: "Access-Control-Allow-Origin", value: "*" }],
    };
    // Staging is never indexed by search engines. The Worker in front of the site adds each
    // page's Content Security Policy.
    if (siteEnvironment !== "staging") return [fonts];
    return [fonts, { source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex" }] }];
  },
};

// The collections are declared with the macro API in src/lib/source.ts.
const withMDX = createMDX();

export default withMDX(config);
