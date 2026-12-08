import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MotionPlayground } from "@/components/motion/motion-playground";
import { siteEnvironment } from "@/lib/build";

export const metadata: Metadata = {
  title: "Motion playground",
  description:
    "Pick a Kolam motion preset, change its duration and easing, watch it replay and copy the code.",
};

/**
 * The motion playground, full screen without the site's header and footer. Still in development,
 * so only staging builds it.
 */
export default function MotionPlaygroundPage() {
  if (siteEnvironment === "production") notFound();
  return (
    <main className="bg-background">
      <MotionPlayground />
    </main>
  );
}
