import { Button } from "@internal/ui/components/button";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Gallery } from "@/components/data-galleries/gallery";
import { tablePreviews } from "@/components/data-galleries/table-previews";
import { InlineCode } from "@/components/site-pages/page-heading";
import { SitePage } from "@/components/site-pages/site-page";
import { phaseContext, siteEnvironment } from "@/lib/build";
import { showsDataPages } from "@/lib/data-pages";
import { galleryGroups } from "@/lib/gallery";
import { readGalleryBlocks } from "@/lib/generated-data";
import { tablesGallery } from "@/lib/tables-gallery";

export const metadata: Metadata = {
  title: "Tables",
  description:
    "Live examples of Kolam’s data table, from a sorted list to pinned, grouped and editable grids. Add any one with npx kolamui add.",
};

/** The Tables gallery: on staging, and on production once phase 3 ships. */
export default function TablesPage() {
  if (!showsDataPages(siteEnvironment, phaseContext)) notFound();
  const groups = galleryGroups(tablesGallery, readGalleryBlocks());
  return (
    <SitePage
      title="Tables"
      lead={
        <>
          Live examples of Kolam’s data table, from a sorted list to pinned, grouped and editable
          grids. Each one is a registry item: open its code, copy it, or add it with{" "}
          <InlineCode>npx kolamui add table-&lt;name&gt;</InlineCode>.
        </>
      }
      actions={
        <Button variant="outline" render={<Link href="/docs/components/data-table" />}>
          Data table docs
        </Button>
      }
      current="/data/tables"
    >
      <Gallery groups={groups} previews={tablePreviews} label="Table examples" />
    </SitePage>
  );
}
