import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { siteEnvironment } from "@/lib/build";
import { WipeLayout } from "./wipe-layout";

export const metadata: Metadata = {
  title: "Page change · Kolam",
  robots: { index: false },
};

/**
 * Internal: two pages of a made-up app inside `KolamWipe`, set up as the motion docs show for the
 * Next.js App Router, so a real route change plays the wipe.
 */
export default function KolamWipeLayout({ children }: { children: ReactNode }) {
  if (siteEnvironment === "production") notFound();
  return <WipeLayout>{children}</WipeLayout>;
}
