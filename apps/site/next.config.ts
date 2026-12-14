import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { phaseContextFromEnv } from "@internal/config/flags";
import { createMDX } from "fumadocs-mdx/next";
import type { NextConfig } from "next";
import { siteEnvironmentFromEnv } from "./src/lib/release.ts";

const repoRoot = fileURLToPath(new URL("../../", import.meta.url));

// Which pages and controls a build shows is fixed when it is built, so the values are inlined.
const siteEnvironment = siteEnvironmentFromEnv(process.env);
const { shippedPhase } = phaseContextFromEnv(process.env);

/**
 * Components in the registry this build serves (staging or public), from the index the registry
 * build writes just before the site build. Empty when it hasn't been built.
 */
function componentCount(): string {
  const registry = siteEnvironment === "production" ? "r" : "r-staging";
  try {
    const index = JSON.parse(
      readFileSync(new URL(`./public/${registry}/index.json`, import.meta.url), "utf8"),
    ) as { items?: { kind?: string; meta?: { family?: string } }[] };
    // Effects are component items too, but they have their own gallery and don't count here.
    return String(
      (index.items ?? []).filter((item) => item.kind === "component" && !item.meta?.family).length,
    );
  } catch {
    return "";
  }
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
  async rewrites() {
    // Every docs page as Markdown: /docs.md and /docs/<slug>.md, every effect page as
    // /effects/<name>.md and every preset page as /motion/<preset>.md.
    return [
      { source: "/docs.md", destination: "/llms.mdx/docs" },
      { source: "/docs/:path*.md", destination: "/llms.mdx/docs/:path*" },
      { source: "/effects/:name.md", destination: "/llms.mdx/effects/:name" },
      { source: "/motion/:preset.md", destination: "/llms.mdx/motion/:preset" },
    ];
  },
  async headers() {
    // Staging is never indexed by search engines. The Worker in front of the site adds each
    // page's Content Security Policy.
    if (siteEnvironment !== "staging") return [];
    return [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex" }] }];
  },
};

// The collections are declared with the macro API in src/lib/source.ts.
const withMDX = createMDX();

export default withMDX(config);
