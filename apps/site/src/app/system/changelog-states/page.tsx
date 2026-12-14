import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Changelog, ChangelogActions } from "@/components/site-pages/changelog";
import { pageHeadings } from "@/components/site-pages/page-headings";
import { SitePage } from "@/components/site-pages/site-page";
import { siteEnvironment } from "@/lib/build";
import { sampleReleases } from "@/lib/changelog-sample";

export const metadata: Metadata = {
  title: "Changelog states · Kolam",
  robots: { index: false },
};

/**
 * Internal: the changelog with sample releases, so every kind of entry, every area chip, the
 * breaking-change note and "Show older releases" can be seen before real releases fill it.
 */
export default function ChangelogStatesPage() {
  if (siteEnvironment === "production") notFound();
  return (
    <SitePage
      {...pageHeadings.changelog}
      actions={<ChangelogActions />}
      className="min-h-dvh bg-background"
    >
      <Changelog releases={sampleReleases} />
    </SitePage>
  );
}
