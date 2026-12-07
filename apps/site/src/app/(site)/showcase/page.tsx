import type { Metadata } from "next";
import { Showcase } from "@/components/site-pages/showcase";
import { showcaseEntries } from "@/lib/site-pages";

export const metadata: Metadata = {
  title: "Built with Kolam",
  description:
    "Products and sites people have made with Kolam UI. Each one is reviewed before it appears here.",
};

/** The approved sites, by category. */
export default function ShowcasePage() {
  return (
    <main className="mx-auto flex w-full max-w-page flex-col px-4 py-10 lg:px-6 lg:py-14">
      <Showcase entries={showcaseEntries()} />
    </main>
  );
}
