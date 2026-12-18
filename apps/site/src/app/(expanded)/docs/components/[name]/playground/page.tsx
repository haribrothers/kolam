import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ComponentPlayground } from "@/components/components-docs/component-page";
import { ExpandedPage } from "@/components/playground-frame/expanded";
import { componentPage, componentPages } from "@/lib/components/catalog";
import { expandedMetadata } from "@/lib/expanded-page";

interface ComponentPlaygroundPageProps {
  params: Promise<{ name: string }>;
}

// Every published component's playground at full width; any other name is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return componentPages().map((page) => ({ name: page.name }));
}

function pageFor(name: string) {
  const page = componentPage(name);
  if (!page) notFound();
  return page;
}

export async function generateMetadata({
  params,
}: ComponentPlaygroundPageProps): Promise<Metadata> {
  const page = pageFor((await params).name);
  return expandedMetadata(page.title, page.summary, `/docs/components/${page.name}`);
}

/** A component's playground on a page of its own. */
export default async function ComponentPlaygroundPage({ params }: ComponentPlaygroundPageProps) {
  const page = pageFor((await params).name);
  return (
    <ExpandedPage>
      <ComponentPlayground page={page} />
    </ExpandedPage>
  );
}
