import type { PhaseContext } from "@internal/config/flags";
import { Button } from "@internal/ui/components/button";
import Link from "next/link";
import { KolamMark } from "../site/icons";
import { BlocksMarquee } from "./blocks-marquee";
import {
  boardSelectSample,
  componentCountLabel,
  homeLinks,
  homeSections,
  marqueeRows,
  shippedKits,
} from "./content";
import { Hero } from "./hero";
import { ArrowRightIcon } from "./icons";
import { PiecesBoard } from "./pieces-board";
import { StudioBand } from "./studio-band";
import { kolamThemeValues, studioThemeCss } from "./theme-samples";
import { WhyKolam } from "./why-kolam";

export interface HomePageProps {
  /** The phases this build has shipped: later sections stay out until theirs ships. */
  context: PhaseContext;
  /** Components in the registry this build serves, or null when it can't be read. */
  componentCount: number | null;
}

function BrowseComponents({ className }: { className: string }) {
  return (
    <Button
      variant="outline"
      size="lg"
      endIcon={<ArrowRightIcon />}
      className={className}
      render={<Link href={homeLinks.components} />}
    >
      Browse components
    </Button>
  );
}

/** The homepage, top to bottom. */
export function HomePage({ context, componentCount }: HomePageProps) {
  const sections = homeSections(context);
  return (
    <main className="flex flex-col">
      <Hero studioPill={sections.studioPill} />

      <div aria-hidden="true" className="relative mx-auto my-10 w-full max-w-page px-5 md:px-6">
        <div className="h-px bg-border" />
        <span className="absolute start-1/2 top-1/2 flex size-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background">
          <KolamMark className="size-5" />
        </span>
      </div>

      <section aria-labelledby="pieces-title" className="px-5 pt-6 pb-16 md:px-6 md:pb-22">
        <div className="mx-auto flex max-w-page flex-col gap-8">
          <div className="flex items-end justify-between gap-6">
            <div className="flex flex-col gap-2">
              <p data-slot="component-count" className="code-sm text-accent-text">
                {componentCountLabel(componentCount)}
              </p>
              <h2
                id="pieces-title"
                className="font-semibold text-[2rem] text-foreground leading-[1.15] tracking-[-0.02em] md:text-[2.5rem]"
              >
                Pieces, not pages.
              </h2>
              <p className="lead text-muted-foreground">Every component is a file you own.</p>
            </div>
            <BrowseComponents className="max-md:hidden" />
          </div>
          <PiecesBoard select={boardSelectSample(context)} />
          <BrowseComponents className="w-full md:hidden" />
        </div>
      </section>

      {sections.studioBand ? (
        <>
          <style href="kolam-home-studio-themes" precedence="default">
            {studioThemeCss()}
          </style>
          <div className="pb-16 md:pb-22">
            <StudioBand seePro={sections.seePro} />
          </div>
        </>
      ) : null}

      <WhyKolam themeValues={kolamThemeValues()} kits={shippedKits(context)} />

      {sections.blocksMarquee ? <BlocksMarquee rows={marqueeRows(context)} /> : null}
    </main>
  );
}
