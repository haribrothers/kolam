import { tokens } from "@kolamui/tokens";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pageHeadings } from "@/components/site-pages/page-headings";
import { Showcase, SubmitButton } from "@/components/site-pages/showcase";
import { SitePage } from "@/components/site-pages/site-page";
import { siteEnvironment } from "@/lib/build";
import { sampleShowcaseEntries } from "@/lib/showcase-sample";
import { samplePicture } from "@/lib/themes-sample";

export const metadata: Metadata = {
  title: "Showcase states · Kolam",
  robots: { index: false },
};

const stone = tokens.color.primitives.families.stone ?? {};
const accents = ["vermilion", "teal", "turmeric", "indigo", "blue", "kumkum"];

/**
 * Internal: the showcase with six sample sites, so the grid, the chips and the links can be seen
 * before real sites are approved. The screenshots are drawings.
 */
export default function ShowcaseStatesPage() {
  if (siteEnvironment === "production") notFound();
  const entries = sampleShowcaseEntries.map((entry, index) => {
    const accent = tokens.color.primitives.families[accents[index % accents.length] ?? ""] ?? {};
    return {
      ...entry,
      image: samplePicture([
        stone["50"] ?? "",
        stone["900"] ?? "",
        stone["900"] ?? "",
        accent["500"] ?? "",
      ]),
    };
  });
  return (
    <SitePage
      {...pageHeadings.showcase}
      actions={<SubmitButton />}
      className="min-h-dvh bg-background"
    >
      <Showcase entries={entries} />
    </SitePage>
  );
}
