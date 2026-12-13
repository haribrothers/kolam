import { Button } from "@internal/ui/components/button";
import { curatedFonts, fontPairings, tokens } from "@kolamui/tokens";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SitePage } from "@/components/site-pages/site-page";
import { TypeTool } from "@/components/type/type-tool";
import { phaseContext, siteEnvironment } from "@/lib/build";
import { source } from "@/lib/source";
import {
  curatedTypeFont,
  scaleRows,
  showsTypePage,
  typeDocsUrl,
  typePageUrl,
} from "@/lib/type-page";

const description =
  "Pick a heading, body and code font from 40 open fonts, or shuffle for a pairing. See it on the type scale and on real screens, then copy one command. Every font installs from Fontsource and is served by your own app.";

export const metadata: Metadata = { title: "Type", description };

/**
 * The Type page: pick or shuffle a heading, body and code font, see the pairing on the type scale
 * and on real screens, and copy the commands that set it. On staging, and on production once
 * phase 3 ships.
 */
export default function TypePage() {
  if (!showsTypePage(siteEnvironment, phaseContext)) notFound();
  // The docs page ships on its own release; until it does, the page doesn't link to it.
  const docs = source.getPage(["typography"]) !== undefined;
  return (
    <SitePage
      title="Type"
      lead={description}
      current={typePageUrl}
      wide
      actions={
        docs ? (
          <Button
            variant="outline"
            render={<Link href={typeDocsUrl} />}
            // A phone wraps the long label instead of pushing the page wider.
            className="h-auto min-h-control max-w-full whitespace-normal py-2 text-start"
          >
            Read the docs: type scale, fonts and Indian scripts →
          </Button>
        ) : null
      }
    >
      <TypeTool
        fonts={curatedFonts.map(curatedTypeFont)}
        pairings={fontPairings}
        scale={scaleRows(tokens.type)}
      />
    </SitePage>
  );
}
