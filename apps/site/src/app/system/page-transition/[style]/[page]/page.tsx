import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { photo } from "@/lib/nav-content";
import { changeStyles } from "../change-styles";

const pages: Record<string, { title: string; lead: string; image: string; alt: string }> = {
  rooms: {
    title: "Rooms",
    lead: "Six rooms under the banyan, each with its own door to the garden.",
    image: "room",
    alt: "A sunlit room full of plants",
  },
  journal: {
    title: "Journal",
    lead: "Notes from the cliff path, the kitchen and the boats that come in at noon.",
    image: "cliffs",
    alt: "A walker on green cliffs above the sea",
  },
};

export const dynamicParams = false;

export function generateStaticParams() {
  return changeStyles.flatMap((style) => Object.keys(pages).map((page) => ({ style, page })));
}

/** Each page has a title of its own, which is what a screen reader hears when the page changes. */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ page: string }>;
}): Promise<Metadata> {
  const shown = pages[(await params).page];
  return shown ? { title: `${shown.title} · Page change · Kolam` } : {};
}

/** One page of the made-up site. */
export default async function ChangePage({ params }: { params: Promise<{ page: string }> }) {
  const shown = pages[(await params).page];
  if (!shown) notFound();
  return (
    <>
      <div className="flex flex-col gap-3 px-6 pt-6 pb-10">
        <h1 className="font-semibold text-5xl text-foreground tracking-tight">{shown.title}</h1>
        <p className="max-w-prose text-lg text-muted-foreground">{shown.lead}</p>
      </div>
      <div className="relative min-h-72 flex-1">
        <img
          src={photo(shown.image)}
          alt={shown.alt}
          className="absolute inset-0 size-full object-cover"
        />
      </div>
    </>
  );
}
