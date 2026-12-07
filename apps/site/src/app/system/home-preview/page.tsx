import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HomePage } from "@/components/home/home-page";
import { SearchProvider } from "@/components/site/search";
import { siteEnvironment } from "@/lib/build";
import { searchDialogProps } from "@/lib/site-content";

// Inlined when the site is built, from the registry index written just before the build.
const componentCount = Number(process.env.KOLAM_COMPONENT_COUNT) || null;

export const metadata: Metadata = {
  title: "Homepage with every phase shipped",
  robots: { index: false },
};

/**
 * Internal, staging only: the homepage as it will look once every phase has shipped, so the
 * sections held back for later phases can be reviewed and tested before they go out.
 */
export default function HomePreviewPage() {
  if (siteEnvironment === "production") notFound();
  return (
    <SearchProvider {...searchDialogProps()}>
      <HomePage context={{ shippedPhase: 12 }} componentCount={componentCount} />
    </SearchProvider>
  );
}
