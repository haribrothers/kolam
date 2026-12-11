import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { IllustrationsGallery } from "@/components/icons/illustrations-gallery";
import { SitePage } from "@/components/site-pages/site-page";
import { phaseContext, siteEnvironment } from "@/lib/build";
import { readRegistryThemes } from "@/lib/generated-data";
import { illustrationsPageUrl, illustrationThemes, showsIconPages } from "@/lib/icon-pages";
import { themeSamplesCss } from "@/lib/themes";

const description =
  "Spot illustrations for empty, error and success states, drawn in kolam line style. They take their colours from your theme.";

export const metadata: Metadata = { title: "Illustrations", description };

/** The illustrations gallery: on staging, and on production once phase 3 ships. */
export default function IllustrationsPage() {
  if (!showsIconPages(siteEnvironment, phaseContext)) notFound();
  const names = new Set<string>(illustrationThemes.map((theme) => theme.value));
  const records = readRegistryThemes().filter((theme) => names.has(theme.name));
  return (
    <SitePage title="Illustrations" lead={description} current={illustrationsPageUrl}>
      <IllustrationsGallery samplesCss={themeSamplesCss(records)} />
    </SitePage>
  );
}
