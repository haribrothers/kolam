import type { Metadata } from "next";
import { pageHeadings } from "@/components/site-pages/page-headings";
import { Showcase, SubmitButton } from "@/components/site-pages/showcase";
import { SitePage } from "@/components/site-pages/site-page";
import { showcaseEntries } from "@/lib/site-pages";

export const metadata: Metadata = {
  title: "Built with Kolam",
  description:
    "Products and sites people have made with Kolam UI. Each one is reviewed before it appears here.",
};

/** The approved sites, by category. */
export default function ShowcasePage() {
  return (
    <SitePage {...pageHeadings.showcase} actions={<SubmitButton />}>
      <Showcase entries={showcaseEntries()} />
    </SitePage>
  );
}
