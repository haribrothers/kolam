import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EffectsGallery } from "@/components/effects/effects-gallery";
import { siteEnvironment } from "@/lib/build";

export const metadata: Metadata = {
  title: "Effects",
  description:
    "Kolam's text, background, card and carousel effects, running in your theme, each with a still form for reduced motion.",
};

/** The effects gallery. Still in development, so only staging builds it. */
export default function EffectsPage() {
  if (siteEnvironment === "production") notFound();
  return (
    <main className="mx-auto flex w-full max-w-page flex-col px-4 py-10 lg:px-6 lg:py-14">
      <EffectsGallery />
    </main>
  );
}
