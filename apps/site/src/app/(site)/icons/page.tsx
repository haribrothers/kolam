import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { IconBrowser } from "@/components/icons/icon-browser";
import { InlineCode } from "@/components/site-pages/page-heading";
import { SitePage } from "@/components/site-pages/site-page";
import { phaseContext, siteEnvironment } from "@/lib/build";
import { iconsPageUrl, showsIconPages } from "@/lib/icon-pages";

export const metadata: Metadata = {
  title: "Icons",
  description:
    "One set of icon names, any icon pack. Search the Kolam icons, preview them in every pack and stroke, and copy them as JSX or SVG.",
};

/** The icon browser: on staging, and on production once phase 3 ships. */
export default function IconsPage() {
  if (!showsIconPages(siteEnvironment, phaseContext)) notFound();
  return (
    <SitePage
      title="Icons"
      lead={
        <>
          One set of names, any icon pack. Components use <InlineCode>@kolamui/icons</InlineCode>,
          so switching packs changes every icon at once. Lucide is the default.
        </>
      }
      current={iconsPageUrl}
    >
      <IconBrowser />
    </SitePage>
  );
}
