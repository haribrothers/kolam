import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PresetDocPage } from "@/components/motion/preset-doc-page";
import { builtPresetNavGroups, builtPresetPage, builtPresetPages } from "@/lib/preset-pages";

interface PresetPageProps {
  params: Promise<{ preset: string }>;
}

// Every built-in preset gets a page at build time, on staging and on production once phase 3
// ships; any other name is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return builtPresetPages().map((page) => ({ preset: page.name }));
}

function pageFor(name: string) {
  const page = builtPresetPage(name);
  if (!page) notFound();
  return page;
}

export async function generateMetadata({ params }: PresetPageProps): Promise<Metadata> {
  const page = pageFor((await params).preset);
  return {
    title: `${page.name} · Motion presets`,
    description: page.lead,
    keywords: [page.name, "motion preset", page.groupTitle],
  };
}

/** One preset's page: its playground, then usage, reduced motion, timing and related presets. */
export default async function PresetPage({ params }: PresetPageProps) {
  const page = pageFor((await params).preset);
  return <PresetDocPage page={page} groups={builtPresetNavGroups()} />;
}
