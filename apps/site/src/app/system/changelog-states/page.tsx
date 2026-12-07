import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Changelog } from "@/components/site-pages/changelog";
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
    <main className="mx-auto flex min-h-dvh w-full max-w-4xl flex-col bg-background px-4 py-10 lg:px-6 lg:py-14">
      <Changelog releases={sampleReleases} />
    </main>
  );
}
