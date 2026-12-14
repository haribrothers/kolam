import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ComponentPage, componentPageMetadata } from "@/components/components-docs/component-page";
import { componentNavGroups, componentPage, componentPages } from "@/lib/components/catalog";
import { componentCategories } from "@/lib/registry-items";

interface ComponentDocPageProps {
  params: Promise<{ name: string }>;
}

// Every published component gets a page at build time; any other name, an effect's included, is
// a 404. Effects have their pages at /effects/<name>.
export const dynamicParams = false;

export function generateStaticParams() {
  return componentPages().map((page) => ({ name: page.name }));
}

const categoryOf = (category: string | undefined) =>
  category ? componentCategories[category] : undefined;

export async function generateMetadata({ params }: ComponentDocPageProps): Promise<Metadata> {
  const page = componentPage((await params).name);
  if (!page) notFound();
  return componentPageMetadata(page, categoryOf(page.category));
}

/** One component's page, generated from its item: install, examples, props, accessibility. */
export default async function ComponentDocPage({ params }: ComponentDocPageProps) {
  const page = componentPage((await params).name);
  if (!page) notFound();
  const category = categoryOf(page.category);
  return (
    <ComponentPage
      page={page}
      breadcrumb={[
        { label: "Components", href: "/docs/components" },
        ...(category
          ? [{ label: category, href: `/docs/components?category=${page.category}` }]
          : []),
      ]}
      nav={{ section: "components", groups: componentNavGroups(), current: page.name }}
    />
  );
}
