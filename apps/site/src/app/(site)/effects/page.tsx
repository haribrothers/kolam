import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EffectsGallery, EffectsGalleryActions } from "@/components/effects/effects-gallery";
import { pageHeadings } from "@/components/site-pages/page-headings";
import { SitePage } from "@/components/site-pages/site-page";
import { phaseContext, siteEnvironment } from "@/lib/build";
import { componentEffectGalleryCards } from "@/lib/components/catalog";
import { showsMotionPages } from "@/lib/motion-pages";

export const metadata: Metadata = {
  title: "Effects",
  description:
    "Kolam's text, background, card and carousel effects, running in your theme, each with a still form for reduced motion.",
};

/** The effects gallery: on staging, and on production once phase 3 ships. */
export default function EffectsPage() {
  if (!showsMotionPages(siteEnvironment, phaseContext)) notFound();
  return (
    <SitePage {...pageHeadings.effects} actions={<EffectsGalleryActions />} current="/effects">
      <EffectsGallery componentEffects={componentEffectGalleryCards()} />
    </SitePage>
  );
}
