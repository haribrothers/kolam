import { Button } from "@internal/ui/components/button";
import { tokens } from "@kolamui/tokens";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LooksShowcase } from "@/components/looks/looks-showcase";
import { SitePage } from "@/components/site-pages/site-page";
import { phaseContext, siteEnvironment } from "@/lib/build";
import { looksDocsUrl, showsLooksPage } from "@/lib/looks-page";
import { looksShowcaseData } from "@/lib/looks-showcase";
import { source } from "@/lib/source";

const description =
  "One set of components, five looks. A look changes borders, depth, surfaces, fields and press feedback; your theme, radius and density stay yours.";

export const metadata: Metadata = { title: "Looks", description };

/**
 * The looks showcase: one sample screen in every look, mode, background and popup, with the
 * look's tokens and the commands that set it. On staging, and on production once phase 3 ships.
 */
export default function LooksPage() {
  if (!showsLooksPage(siteEnvironment, phaseContext)) notFound();
  // The docs page ships on its own release; until it does, the showcase doesn't link to it.
  const docs = source.getPage(["looks"]) !== undefined;
  return (
    <SitePage
      title="Looks"
      lead={description}
      current="/looks"
      wide
      actions={
        docs ? (
          <Button
            variant="outline"
            render={<Link href={looksDocsUrl} />}
            // A phone wraps the long label instead of pushing the page wider.
            className="h-auto min-h-control max-w-full whitespace-normal py-2 text-start"
          >
            Read the docs: setting a look, its tokens and Glass →
          </Button>
        ) : null
      }
    >
      <LooksShowcase data={looksShowcaseData(tokens)} />
    </SitePage>
  );
}
