import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MotionPlayground } from "@/components/motion/motion-playground";
import { phaseContext, siteEnvironment } from "@/lib/build";
import { showsMotionPages } from "@/lib/motion-pages";

export const metadata: Metadata = {
  title: "Motion playground",
  description:
    "Pick a Kolam motion preset, change its duration and easing, watch it replay and copy the code.",
};

/**
 * The motion playground, full screen without the site's header and footer: on staging, and on
 * production once phase 3 ships.
 */
export default function MotionPlaygroundPage() {
  if (!showsMotionPages(siteEnvironment, phaseContext)) notFound();
  return (
    <main className="bg-background">
      <MotionPlayground />
    </main>
  );
}
