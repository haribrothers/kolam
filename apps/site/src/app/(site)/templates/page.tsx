import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InlineCode } from "@/components/site-pages/page-heading";
import { SitePage } from "@/components/site-pages/site-page";
import { TemplatesBrowser } from "@/components/templates/templates-browser";
import { phaseContext, siteEnvironment } from "@/lib/build";
import { readRegistryItems } from "@/lib/generated-data";
import { isSectionShown } from "@/lib/motion-pages";
import { galleryTemplates, templatesPageUrl } from "@/lib/templates";

export const metadata: Metadata = {
  title: "Templates",
  description:
    "Whole apps and sites built from Kolam components, for Next.js and Vite. Start one with npx kolamui init --template.",
};

/** The starters and every template of the served registry: on staging, and on production once phase 4 ships. */
export default async function TemplatesPage() {
  if (!isSectionShown("templates", siteEnvironment, phaseContext)) notFound();
  return (
    <SitePage
      title="Templates"
      lead={
        <>
          Whole apps and sites, ready to run. Start one with{" "}
          <InlineCode>npx kolamui init --template</InlineCode> and make it yours.
        </>
      }
      current={templatesPageUrl}
    >
      <TemplatesBrowser cards={galleryTemplates(await readRegistryItems())} />
    </SitePage>
  );
}
