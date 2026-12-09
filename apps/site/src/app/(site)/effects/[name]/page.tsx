import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ComponentPage, componentPageMetadata } from "@/components/components-docs/component-page";
import { phaseContext, siteEnvironment } from "@/lib/build";
import { effectNavGroups, effectPage, effectPages } from "@/lib/components/catalog";
import { effectFamilyLabel } from "@/lib/effects-gallery";
import { showsMotionPages } from "@/lib/motion-pages";

interface EffectPageProps {
  params: Promise<{ name: string }>;
}

// Every published effect gets a page at build time, on staging and on production once phase 3
// ships; any other name is a 404.
export const dynamicParams = false;

const shown = showsMotionPages(siteEnvironment, phaseContext);

export function generateStaticParams() {
  return shown ? effectPages().map((page) => ({ name: page.name })) : [];
}

function pageFor(name: string) {
  const page = shown ? effectPage(name) : undefined;
  if (!page) notFound();
  return page;
}

export async function generateMetadata({ params }: EffectPageProps): Promise<Metadata> {
  const page = pageFor((await params).name);
  return componentPageMetadata(page, page.family ? effectFamilyLabel(page.family) : undefined);
}

/** One effect's page, on the component page template, under Effects and its family. */
export default async function EffectPage({ params }: EffectPageProps) {
  const page = pageFor((await params).name);
  return (
    <ComponentPage
      page={page}
      breadcrumb={[
        { label: "Effects", href: "/effects" },
        ...(page.family ? [{ label: effectFamilyLabel(page.family) }] : []),
      ]}
      nav={{ section: "effects", groups: effectNavGroups(), current: page.name }}
    />
  );
}
