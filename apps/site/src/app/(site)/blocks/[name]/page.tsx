import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DataBlockView } from "@/components/data-blocks/data-block-view";
import { InlineCode, PageHeading } from "@/components/site-pages/page-heading";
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
    <main className="mx-auto flex w-full max-w-page flex-col gap-8 px-4 py-10 lg:px-6 lg:py-14">
      <PageHeading
        title={block.title}
        lead={
          <>
            Sample data. Install it with <InlineCode>kolam add {block.name}</InlineCode>.
          </>
        }
      />
      <DataBlockView name={block.name} />
    </main>
  );
}
