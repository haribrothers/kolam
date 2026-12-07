import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { phaseContextFromEnv } from "@internal/config/flags";
import { createMDX } from "fumadocs-mdx/next";
import type { NextConfig } from "next";
import {
  playgroundContentSecurityPolicy,
  sandpackBundlerOrigin,
} from "./src/lib/playground/security.ts";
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
    ) as { items?: { kind?: string }[] };
    return String((index.items ?? []).filter((item) => item.kind === "component").length);
  } catch {
    return "";
  }
}

/** The installed Sandpack client's version, which names its bundler's origin. */
function sandpackClientVersion(): string {
  // The package doesn't export its package.json, so it is read next to the resolved entry.
  const entry = createRequire(import.meta.url).resolve("@codesandbox/sandpack-client");
  const manifest = new URL("../package.json", pathToFileURL(entry));
  return (JSON.parse(readFileSync(manifest, "utf8")) as { version: string }).version;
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
    // Every docs page as Markdown: /docs.md and /docs/<slug>.md.
    return [
      { source: "/docs.md", destination: "/llms.mdx/docs" },
      { source: "/docs/:path*.md", destination: "/llms.mdx/docs/:path*" },
    ];
  },
  async headers() {
    const playground = {
      source: "/playground",
      headers: [
        {
          key: "Content-Security-Policy",
          value: playgroundContentSecurityPolicy({
            bundlerOrigin: sandpackBundlerOrigin(sandpackClientVersion()),
            development: process.env.NODE_ENV === "development",
          }),
        },
      ],
    };
    // Staging is never indexed by search engines.
    if (siteEnvironment !== "staging") return [playground];
    return [
      { source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
      playground,
    ];
  },
};

// The collections are declared with the macro API in src/lib/source.ts.
const withMDX = createMDX();

export default withMDX(config);
