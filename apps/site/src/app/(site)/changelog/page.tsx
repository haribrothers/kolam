import type { Metadata } from "next";
import { Changelog } from "@/components/site-pages/changelog";
import { siteUrl } from "@/lib/build";
import { changelogFeedPath } from "@/lib/changelog";
import { changelogReleases } from "@/lib/site-pages";

export const metadata: Metadata = {
  title: "Changelog",
  description:
    "What’s new in Kolam UI, the CLI and Studio. Run npx kolamui diff to see which of your components have updates.",
  // Feed readers find the feed from the page's address.
  alternates: {
    types: {
      "application/rss+xml": [{ url: `${siteUrl}${changelogFeedPath}`, title: "Kolam changelog" }],
    },
  },
};

/** Every release, newest first, filtered by area. */
export default function ChangelogPage() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col px-4 py-10 lg:px-6 lg:py-14">
      <Changelog releases={changelogReleases()} />
    </main>
  );
}
