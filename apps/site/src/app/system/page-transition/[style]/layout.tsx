import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { siteEnvironment } from "@/lib/build";
import { ChangeLayout } from "./change-layout";
import { isChangeStyle } from "./change-styles";

export const metadata: Metadata = {
  title: "Page change · Kolam",
  robots: { index: false },
};

/**
 * Internal: two pages of a made-up site inside `PageTransition`, one copy per style, set up as the
 * motion docs show for the Next.js App Router, so a real route change plays each style.
 */
export default async function PageTransitionLayout({
  params,
  children,
}: {
  params: Promise<{ style: string }>;
  children: ReactNode;
}) {
  const { style } = await params;
  if (siteEnvironment === "production" || !isChangeStyle(style)) notFound();
  return <ChangeLayout change={style}>{children}</ChangeLayout>;
}
