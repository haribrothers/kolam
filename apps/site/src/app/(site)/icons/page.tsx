import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { IconBrowser } from "@/components/icons/icon-browser";
import { IconsNav } from "@/components/icons/icons-nav";
import { InlineCode, PageHeading } from "@/components/site-pages/page-heading";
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
    <main className="mx-auto flex w-full max-w-page flex-col gap-8 px-4 py-10 lg:px-6 lg:py-14">
      <IconsNav current={iconsPageUrl} />
      <PageHeading
        title="Icons"
        lead={
          <>
            One set of names, any icon pack. Components use <InlineCode>@kolamui/icons</InlineCode>,
            so switching packs changes every icon at once. Lucide is the default.
          </>
        }
      />
      <IconBrowser />
    </main>
  );
}
