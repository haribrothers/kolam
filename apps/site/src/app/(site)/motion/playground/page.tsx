import { notFound } from "next/navigation";
import { OldPlayground } from "@/components/motion/old-playground";
import { builtPresetPages } from "@/lib/preset-pages";

/** The old motion playground's address. Each preset now has its own page. */
export default function OldPlaygroundPage() {
  const pages = builtPresetPages();
  if (pages.length === 0) notFound();
  return <OldPlayground presets={pages.map((page) => page.name)} />;
}
