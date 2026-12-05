import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { mdxComponents } from "@/components/docs/mdx-components";
import { PageHeader } from "@/components/docs/page-header";
import { Pager } from "@/components/docs/pager";
import { Toc, TocCollapsible, TocProvider } from "@/components/docs/toc";
import { breadcrumbFor, neighbours } from "@/lib/page-tree";
import { source } from "@/lib/source";

interface DocsPageProps {
  params: Promise<{ slug?: string[] }>;
}

// Every docs page is built ahead of time; any other /docs path is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return source.generateParams();
}

export async function generateMetadata({ params }: DocsPageProps): Promise<Metadata> {
  const page = source.getPage((await params).slug);
  if (!page) notFound();
  return { title: page.data.title, description: page.data.description };
}

export default async function DocsPage({ params }: DocsPageProps) {
  const page = source.getPage((await params).slug);
  if (!page) notFound();
  const tree = source.getPageTree();
  const { body: Body, toc, title, description, release } = page.data;

  return (
    <TocProvider toc={toc}>
      <div className="flex justify-center gap-12 px-4 py-8 sm:px-8 lg:py-12 xl:px-12">
        <main className="flex w-full min-w-0 max-w-prose flex-col">
          <PageHeader
            breadcrumb={breadcrumbFor(tree, page.url)}
            title={title}
            description={description}
            release={release}
          />
          <div className="mt-6 lg:hidden">
            <TocCollapsible toc={toc} />
          </div>
          <article className="kolam-prose mt-2">
            <Body components={mdxComponents} />
          </article>
          <Pager {...neighbours(tree, page.url)} />
        </main>
        <div className="hidden w-56 shrink-0 lg:block">
          <div className="sticky top-28">
            <Toc toc={toc} />
          </div>
        </div>
      </div>
    </TocProvider>
  );
}
