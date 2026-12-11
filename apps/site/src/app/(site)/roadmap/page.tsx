import type { Metadata } from "next";
import { pageHeadings } from "@/components/site-pages/page-headings";
import { Roadmap, RoadmapActions } from "@/components/site-pages/roadmap";
import { SitePage } from "@/components/site-pages/site-page";
import { roadmapItems } from "@/lib/site-pages";

export const metadata: Metadata = {
  title: "Roadmap",
  description:
    "What we’re building now and what comes after. Plans change — the changelog is the record of what shipped.",
};

/** What is being built now, next and later. */
export default function RoadmapPage() {
  return (
    <SitePage {...pageHeadings.roadmap} actions={<RoadmapActions />}>
      <Roadmap items={roadmapItems()} />
    </SitePage>
  );
}
