import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AiBlockRules } from "@/components/blocks/ai-rules";
import { BlockFrame } from "@/components/blocks/block-frame";
import { BlocksLayout } from "@/components/blocks/blocks-nav";
import { CategoryGrid } from "@/components/blocks/category-grid";
import { InlineCode } from "@/components/site-pages/page-heading";
import { SitePage } from "@/components/site-pages/site-page";
import {
  blockCategories,
  blockCategoryUrl,
  blockCountLabel,
  blockNav,
  blockSection,
  blocksPageUrl,
  countBlocks,
  frameColumns,
  galleryBlocks,
} from "@/lib/blocks";
import { blockFacts, readRegistryItems } from "@/lib/generated-data";

// Frames that share a row stack under 1024 px.
const gridColumns = {
  1: "grid-cols-1",
  2: "grid-cols-1 lg:grid-cols-2",
  3: "grid-cols-1 lg:grid-cols-3",
} as const;

interface CategoryPageProps {
  params: Promise<{ category: string }>;
}

// A category without a block in the served registry has no page.
export const dynamicParams = false;

const readCategories = async () => blockCategories(galleryBlocks(await readRegistryItems()));

export async function generateStaticParams() {
  const pages = blockNav(await readCategories()).flatMap((group) => group.links);
  return pages
    .filter((page) => page.href !== blocksPageUrl)
    .map((page) => ({ category: page.href.slice(blocksPageUrl.length + 1) }));
}

async function readSection(params: CategoryPageProps["params"]) {
  const { category: slug } = await params;
  const categories = await readCategories();
  const section = blockSection(categories, slug);
  if (!section) notFound();
  return { slug, categories, section };
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { section } = await readSection(params);
  const label = section.kind === "category" ? section.category.label : `${section.label} blocks`;
  return {
    title: label,
    description: `${label} built from Kolam components, live in light and dark. Install any one with npx kolamui add.`,
  };
}

/** One category's blocks, each live in a frame, or the categories of a topic such as Marketing. */
export default async function BlockCategoryPage({ params }: CategoryPageProps) {
  const { slug, categories, section } = await readSection(params);
  const count =
    section.kind === "category" ? section.category.blocks.length : countBlocks(section.categories);
  return (
    <SitePage
      wide
      title={section.kind === "category" ? section.category.label : section.label}
      lead={
        <>
          {blockCountLabel(count)} to copy and paste, or install with{" "}
          <InlineCode>npx kolamui add</InlineCode>.
        </>
      }
      current={blocksPageUrl}
    >
      <BlocksLayout groups={blockNav(categories)} current={blockCategoryUrl(slug)}>
        {section.kind === "category" ? (
          <div className={`grid gap-6 ${gridColumns[frameColumns(slug)]}`}>
            {section.category.blocks.map((block) => (
              <BlockFrame key={block.name} block={block} uses={blockFacts(block.name)?.uses} />
            ))}
          </div>
        ) : (
          <>
            {slug === "ai" ? <AiBlockRules /> : null}
            <CategoryGrid categories={section.categories} />
          </>
        )}
      </BlocksLayout>
    </SitePage>
  );
}
