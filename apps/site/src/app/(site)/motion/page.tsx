import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PresetGallery } from "@/components/motion/preset-gallery";
import { siteEnvironment } from "@/lib/build";

export const metadata: Metadata = {
  title: "Motion presets",
  description:
    "Every Kolam motion preset, playing on hover: enter, exit, layout, attention and the kolam trace.",
};

/** The preset gallery. Still in development, so only staging builds it. */
export default function MotionPresetsPage() {
  if (siteEnvironment === "production") notFound();
  return (
    <main className="mx-auto flex w-full max-w-page flex-col px-4 py-10 lg:px-6 lg:py-14">
      <PresetGallery />
    </main>
  );
}
