import "./home.css";
import type { PhaseContext } from "@internal/config/flags";
import { ComponentsBento } from "./bento/components-bento";
import { BlocksMarquee } from "./blocks-marquee";
import { homeSections, marqueeRows } from "./content";
import { Hero } from "./hero";
import { NameBand } from "./name-band";
import { StudioBand } from "./studio-band";
import { WhyKolam } from "./why-kolam";

export interface HomePageProps {
  /** The phases this build has shipped: later sections stay out until theirs ships. */
  context: PhaseContext;
  /** Components in the registry this build serves, or null when it can't be read. */
  componentCount: number | null;
}

/** The homepage, top to bottom. */
export function HomePage({ context, componentCount }: HomePageProps) {
  const sections = homeSections(context);
  return (
    <main className="flex flex-col overflow-x-clip">
      <Hero studioPill={sections.studioPill} />
      <NameBand />
      <ComponentsBento componentCount={componentCount} />
      {sections.blocksMarquee ? <BlocksMarquee rows={marqueeRows(context)} /> : null}
      {sections.studioBand ? <StudioBand seePro={sections.seePro} /> : null}
      <WhyKolam />
    </main>
  );
}
