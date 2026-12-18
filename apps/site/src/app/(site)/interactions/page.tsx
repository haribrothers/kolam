import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EffectsGallery, EffectsGalleryActions } from "@/components/effects/effects-gallery";
import { pageHeadings } from "@/components/site-pages/page-headings";
import { SitePage } from "@/components/site-pages/site-page";
import { phaseContext, siteEnvironment } from "@/lib/build";
import { componentEffectGalleryCards } from "@/lib/components/catalog";
import { showsMotionPages } from "@/lib/motion-pages";

export const metadata: Metadata = {
  title: "Interactions",
  description:
    "How Kolam's components press, load and confirm: component effects and feedback, running in your theme, each with a still form for reduced motion.",
};

/** The interactions gallery: on staging, and on production once phase 3 ships. */
export default function InteractionsPage() {
  if (!showsMotionPages(siteEnvironment, phaseContext)) notFound();
  return (
    <SitePage
      {...pageHeadings.interactions}
      actions={<EffectsGalleryActions />}
      current="/interactions"
    >
      <EffectsGallery page="interactions" componentEffects={componentEffectGalleryCards()} />
    </SitePage>
  );
}
