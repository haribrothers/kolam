import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EffectsGallery, EffectsGalleryActions } from "@/components/effects/effects-gallery";
import { pageHeadings } from "@/components/site-pages/page-headings";
import { SitePage } from "@/components/site-pages/site-page";
import { phaseContext, siteEnvironment } from "@/lib/build";
import { libraryGallery } from "@/lib/components/library-gallery";
import { showsMotionPages } from "@/lib/motion-pages";

export const metadata: Metadata = {
  title: "Backgrounds",
  description:
    "Kolam's moving backgrounds, running in your theme, each with a quiet zone behind your text and a still form for reduced motion.",
};

/** The backgrounds gallery: on staging, and on production once phase 3 ships. */
export default function BackgroundsPage() {
  if (!showsMotionPages(siteEnvironment, phaseContext)) notFound();
  return (
    <SitePage
      {...pageHeadings.backgrounds}
      actions={<EffectsGalleryActions />}
      current="/backgrounds"
    >
      <EffectsGallery {...libraryGallery("backgrounds")} />
    </SitePage>
  );
}
