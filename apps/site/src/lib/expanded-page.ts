import type { Metadata } from "next";
import { siteUrl } from "./build.ts";

/**
 * What an expanded playground's page says about itself: it shows what the item's own page shows,
 * so search engines are sent there and never list it.
 */
export function expandedMetadata(title: string, description: string, itemPath: string): Metadata {
  return {
    title: `${title} playground`,
    description,
    robots: { index: false, follow: true },
    alternates: { canonical: `${siteUrl}${itemPath}` },
  };
}
