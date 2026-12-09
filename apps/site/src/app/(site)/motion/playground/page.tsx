import { notFound, permanentRedirect } from "next/navigation";
import { firstPresetHref, presetHref } from "@/lib/preset-page";
import { builtPresetPages } from "@/lib/preset-pages";

interface OldPlaygroundProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/**
 * The old motion playground's address. Each preset now has its own page, so
 * `/motion/playground?preset=pop` moves permanently to `/motion/pop`, and no preset or an unknown
 * one to `/motion/fade-up`. A 404 where the motion pages aren't published.
 */
export default async function OldPlaygroundPage({ searchParams }: OldPlaygroundProps) {
  const pages = builtPresetPages();
  if (pages.length === 0) notFound();
  const wanted = (await searchParams).preset;
  const page = pages.find((entry) => entry.name === wanted);
  permanentRedirect(page ? presetHref(page.name) : firstPresetHref);
}
