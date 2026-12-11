import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DataBlockView } from "@/components/data-blocks/data-block-view";
import { InlineCode } from "@/components/site-pages/page-heading";
import { SitePage } from "@/components/site-pages/site-page";
import { phaseContext, siteEnvironment } from "@/lib/build";
import { dataBlocks, showsDataPages } from "@/lib/data-pages";

interface BlockPageProps {
  params: Promise<{ name: string }>;
}

// The data blocks get a page at build time, on staging and on production once phase 3 ships; any
// other name is a 404.
export const dynamicParams = false;

const shown = showsDataPages(siteEnvironment, phaseContext);

export function generateStaticParams() {
  return shown ? dataBlocks.map((block) => ({ name: block.name })) : [];
}

function blockFor(name: string) {
  const block = shown ? dataBlocks.find((entry) => entry.name === name) : undefined;
  if (!block) notFound();
  return block;
}

export async function generateMetadata({ params }: BlockPageProps): Promise<Metadata> {
  const block = blockFor((await params).name);
  return { title: block.title, description: block.description };
}

/** One data block, live, with the command that installs it. */
export default async function BlockPage({ params }: BlockPageProps) {
  const block = blockFor((await params).name);
  return (
    <SitePage
      title={block.title}
      lead={
        <>
          Sample data. Install it with <InlineCode>kolam add {block.name}</InlineCode>.
        </>
      }
    >
      <DataBlockView name={block.name} />
    </SitePage>
  );
}
