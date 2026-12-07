import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PlaygroundLoader } from "@/components/playground/playground-loader";
import { SearchProvider } from "@/components/site/search";
import { readPlaygroundManifest } from "@/lib/generated-data";
import { searchDialogProps } from "@/lib/site-content";

export const metadata: Metadata = {
  title: "Playground",
  description:
    "Try Kolam components in your browser: edit the code, switch primitives and themes, and share a link.",
};

/**
 * The browser playground, full screen without the site's header and footer. A build whose
 * registry lacks a starter component leaves the page out.
 */
export default function PlaygroundPage() {
  const manifest = readPlaygroundManifest();
  if (!manifest.available) notFound();
  return (
    <SearchProvider {...searchDialogProps()}>
      <PlaygroundLoader manifest={manifest} />
    </SearchProvider>
  );
}
