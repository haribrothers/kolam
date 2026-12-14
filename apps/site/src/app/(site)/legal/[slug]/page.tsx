import { Breadcrumb } from "@internal/ui/components/breadcrumb";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LegalNav } from "@/components/docs/legal-nav";
import { mdxComponents } from "@/components/docs/mdx-components";
import { Toc, TocCollapsible, TocProvider } from "@/components/docs/toc";
import { legal } from "@/lib/source";

interface LegalPageProps {
  params: Promise<{ slug: string }>;
}

/** The legal pages, in the order the sidebar lists them. */
const order = ["terms", "privacy", "licence"];

const slugOf = (path: string) => path.replace(/\.mdx?$/, "");

function legalPages() {
  return legal.entries
    .map((entry) => ({ slug: slugOf(entry.info.path), entry }))
    .sort((a, b) => order.indexOf(a.slug) - order.indexOf(b.slug));
}

export const dynamicParams = false;

export function generateStaticParams() {
  return legalPages().map(({ slug }) => ({ slug }));
}

function findPage(slug: string) {
  return legalPages().find((page) => page.slug === slug)?.entry;
}

export async function generateMetadata({ params }: LegalPageProps): Promise<Metadata> {
  const page = findPage((await params).slug);
  if (!page) notFound();
  return { title: page.title, description: page.description };
}

/** "24 November 2026" from 2026-11-24; text that isn't a date yet is shown as written. */
function formatDate(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));
}

export default async function LegalPage({ params }: LegalPageProps) {
  const { slug } = await params;
  const page = findPage(slug);
  if (!page) notFound();
  const Body = page.body;
  const links = legalPages().map(({ slug: other, entry }) => ({
    href: `/legal/${other}`,
    title: entry.title,
  }));

  return (
    <TocProvider toc={page.toc}>
      <div className="mx-auto flex w-full max-w-360 flex-1 gap-12 px-4 py-8 sm:px-8 lg:py-12">
        <div className="hidden w-60 shrink-0 lg:block">
          <div className="sticky top-28">
            <LegalNav links={links} current={`/legal/${slug}`} />
          </div>
        </div>
        <main className="mx-auto flex w-full min-w-0 max-w-prose flex-col">
          <Breadcrumb
            items={[{ label: "Kolam", href: "/" }, { label: "Legal" }, { label: page.title }]}
          />
          <h1 className="mt-3 font-semibold text-3xl text-foreground tracking-tight sm:text-4xl">
            {page.title}
          </h1>
          <p className="mt-2 text-muted-foreground text-sm">
            Last updated {formatDate(page.updated)}
          </p>
          <div className="mt-6 lg:hidden">
            <TocCollapsible toc={page.toc} />
          </div>
          <article className="kolam-prose @container mt-4 border-border border-t pt-2">
            <Body components={mdxComponents} />
          </article>
        </main>
        <div className="hidden w-56 shrink-0 xl:block">
          <div className="sticky top-28">
            <Toc toc={page.toc} />
          </div>
        </div>
      </div>
    </TocProvider>
  );
}
