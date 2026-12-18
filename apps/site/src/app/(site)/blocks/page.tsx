import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlocksLayout } from "@/components/blocks/blocks-nav";
import { CategoryGrid } from "@/components/blocks/category-grid";
import { InlineCode } from "@/components/site-pages/page-heading";
import { SitePage } from "@/components/site-pages/site-page";
import { blockCategories, blockNav, blocksPageUrl, galleryBlocks } from "@/lib/blocks";
import { readRegistryItems } from "@/lib/generated-data";

export const metadata: Metadata = {
  title: "Blocks",
  description:
    "Sections and screens built from Kolam components. Copy and paste, or install with npx kolamui add.",
};

/** Every category that has a block in the served registry. */
export default async function BlocksPage() {
  const categories = blockCategories(galleryBlocks(await readRegistryItems()));
  if (categories.length === 0) notFound();
  return (
    <SitePage
      wide
      title="Blocks"
      lead={
        <>
          Copy and paste, or install with <InlineCode>npx kolamui add</InlineCode>. Every block uses
          your theme tokens.
        </>
      }
      current={blocksPageUrl}
    >
      <BlocksLayout groups={blockNav(categories)} current={blocksPageUrl}>
        <CategoryGrid categories={categories} />
      </BlocksLayout>
    </SitePage>
  );
}
