import "./home.css";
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
import { eyebrow, sectionTitle } from "./styles";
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
    <main className="flex flex-col overflow-x-clip">
      <Hero studioPill={sections.studioPill} />

      <div aria-hidden="true" className="px-5 md:px-6">
        <div className="relative mx-auto h-px max-w-page bg-border">
          <span className="absolute start-1/2 top-1/2 flex size-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background md:size-10">
            <KolamMark className="size-4.5 md:size-5" />
          </span>
        </div>
      </div>

      <section aria-labelledby="pieces-title" className="px-5 py-14 md:px-6 md:py-22">
        <div className="mx-auto flex max-w-page flex-col gap-6 md:gap-10">
          <div className="flex items-end justify-between gap-6">
            <div className="flex flex-col gap-2.5 md:gap-3">
              <p data-slot="component-count" className={eyebrow}>
                {componentCountLabel(componentCount)}
              </p>
              <h2 id="pieces-title" className={sectionTitle}>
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
          <StudioBand seePro={sections.seePro} />
        </>
      ) : null}

      <WhyKolam themeValues={kolamThemeValues()} kits={shippedKits(context)} />

      {sections.blocksMarquee ? <BlocksMarquee rows={marqueeRows(context)} /> : null}
    </main>
  );
}
