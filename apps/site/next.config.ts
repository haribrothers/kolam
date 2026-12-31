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
  // The site is a folder of files: scripts/static-site.ts adds what the host needs beside them.
  output: "export",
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

// The collections are declared with the macro API in src/lib/source.ts.
const withMDX = createMDX();

export default withMDX(config);
