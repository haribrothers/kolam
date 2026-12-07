import type { Metadata } from "next";
import { Roadmap } from "@/components/site-pages/roadmap";
import { roadmapItems } from "@/lib/site-pages";

export const metadata: Metadata = {
  title: "Roadmap",
  description:
    "What we’re building now and what comes after. Plans change — the changelog is the record of what shipped.",
};

/** What is being built now, next and later. */
export default function RoadmapPage() {
  return (
    <main className="mx-auto flex w-full max-w-page flex-col px-4 py-10 lg:px-6 lg:py-14">
      <Roadmap items={roadmapItems()} />
    </main>
  );
}
