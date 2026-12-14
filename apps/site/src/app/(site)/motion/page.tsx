import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PresetGallery, PresetGalleryActions } from "@/components/motion/preset-gallery";
import { pageHeadings } from "@/components/site-pages/page-headings";
import { SitePage } from "@/components/site-pages/site-page";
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
    <SitePage {...pageHeadings.motion} actions={<PresetGalleryActions />} current="/motion">
      <PresetGallery />
    </SitePage>
  );
}
