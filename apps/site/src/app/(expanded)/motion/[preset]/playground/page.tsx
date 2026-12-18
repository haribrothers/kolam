import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PresetPlayground } from "@/components/motion/preset-playground";
import { ExpandedPage } from "@/components/playground-frame/expanded";
import { siteUrl } from "@/lib/build";
import { playgroundThemes } from "@/lib/components/preview-options";
import { expandedMetadata } from "@/lib/expanded-page";
import { presetHref } from "@/lib/preset-page";
import { builtPresetPage, builtPresetPages } from "@/lib/preset-pages";

interface PresetPlaygroundPageProps {
  params: Promise<{ preset: string }>;
}

// Every built-in preset's playground at full width; any other name is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return builtPresetPages().map((page) => ({ preset: page.name }));
}

function pageFor(name: string) {
  const page = builtPresetPage(name);
  if (!page) notFound();
  return page;
}

export async function generateMetadata({ params }: PresetPlaygroundPageProps): Promise<Metadata> {
  const page = pageFor((await params).preset);
  return expandedMetadata(page.name, page.lead, presetHref(page.name));
}

/** A preset's playground on a page of its own. */
export default async function PresetPlaygroundPage({ params }: PresetPlaygroundPageProps) {
  const page = pageFor((await params).preset);
  return (
    <ExpandedPage>
      <PresetPlayground page={page} siteUrl={siteUrl} themes={playgroundThemes} />
    </ExpandedPage>
  );
}
