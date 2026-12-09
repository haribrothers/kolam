import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PresetGallery } from "@/components/motion/preset-gallery";
import { phaseContext, siteEnvironment } from "@/lib/build";
import { showsMotionPages } from "@/lib/motion-pages";

export const metadata: Metadata = {
  title: "Motion presets",
  description:
    "Every Kolam motion preset, playing on hover: enter, exit, layout, attention and the kolam trace.",
};

/** The preset gallery: on staging, and on production once phase 3 ships. */
export default function MotionPresetsPage() {
  if (!showsMotionPages(siteEnvironment, phaseContext)) notFound();
  return (
    <main className="mx-auto flex w-full max-w-page flex-col px-4 py-10 lg:px-6 lg:py-14">
      <PresetGallery />
    </main>
  );
}
