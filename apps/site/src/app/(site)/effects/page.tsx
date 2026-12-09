import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EffectsGallery } from "@/components/effects/effects-gallery";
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
    <main className="mx-auto flex w-full max-w-page flex-col px-4 py-10 lg:px-6 lg:py-14">
      <EffectsGallery componentEffects={componentEffectGalleryCards()} />
    </main>
  );
}
