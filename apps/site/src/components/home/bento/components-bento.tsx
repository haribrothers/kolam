import { Button } from "@internal/ui/components/button";
import Link from "next/link";
import type { ComponentType } from "react";
import {
  type BentoTile,
  type BentoTileId,
  bentoTiles,
  componentNames,
  componentsSection,
  homeLinks,
} from "../content";
import { ArrowRightIcon } from "../icons";
import { eyebrow, section, sectionHead, sectionLead, sectionTitle, wrap } from "../styles";
import { ChartTile } from "./chart-tile";
import { ChatTile } from "./chat-tile";
import { DateTile } from "./date-tile";
import { FormTile } from "./form-tile";
import { PaletteTile } from "./palette-tile";
import { TableTile } from "./table-tile";

const tiles: Record<BentoTileId, ComponentType<{ tile: BentoTile }>> = {
  table: TableTile,
  palette: PaletteTile,
  date: DateTile,
  chart: ChartTile,
  form: FormTile,
  chat: ChatTile,
};

/** The tile that closes the grid: the component count over a wall of their names. */
function StatementTile({ count }: { count: number }) {
  return (
    <div
      data-slot="statement-tile"
      className="relative flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-border bg-background-sunken md:justify-end"
    >
      <div
        aria-hidden="true"
        className="home-names relative flex h-[9.375rem] flex-wrap content-start gap-2 overflow-hidden px-5 pt-5 md:absolute md:inset-x-6 md:top-6 md:h-auto md:overflow-visible md:p-0"
      >
        {componentNames.map((name) => (
          <span
            key={name}
            className="whitespace-nowrap rounded-full border border-border bg-background px-2.5 py-1 text-[0.8125rem] text-muted-foreground"
          >
            {name}
          </span>
        ))}
      </div>
      <p className="relative p-5 text-[1.0625rem] text-muted-foreground leading-[1.45] md:p-6">
        Base UI or Radix
        <span className="mt-1 block font-semibold text-[7.5rem] text-foreground leading-[0.95] tracking-[-0.05em]">
          {count}
        </span>
        <span className="mt-3 block max-w-[22ch]">
          components, and every one is a file you own.
        </span>
      </p>
    </div>
  );
}

/**
 * "Pieces that already work.": six tiles, each acting out one task with a real component, and
 * the component count. One column on a phone, two on a tablet, the 12-column grid from 1280 px.
 */
export function ComponentsBento({ componentCount }: { componentCount: number | null }) {
  return (
    <section aria-labelledby="pieces-title" className={section}>
      <div className={wrap}>
        <div className={sectionHead}>
          <div>
            <p className={eyebrow}>{componentsSection.eyebrow}</p>
            <h2 id="pieces-title" className={sectionTitle}>
              {componentsSection.title}
            </h2>
            <p className={sectionLead}>{componentsSection.lead}</p>
          </div>
          <Button
            variant="outline"
            endIcon={<ArrowRightIcon />}
            className="shrink-0 max-md:mt-5"
            render={<Link href={homeLinks.components} />}
          >
            Browse components
          </Button>
        </div>
        <div
          data-slot="components-bento"
          className="grid auto-rows-auto grid-cols-1 gap-4 md:grid-cols-2 md:grid-rows-[27.5rem_repeat(3,22.5rem)_25rem] xl:grid-cols-12 xl:grid-rows-[29.375rem_27.5rem_26.25rem]"
        >
          {bentoTiles.map((tile) => {
            const TileView = tiles[tile.id];
            return <TileView key={tile.id} tile={tile} />;
          })}
          {componentCount ? (
            <div className="xl:col-span-4 [&>*]:h-full">
              <StatementTile count={componentCount} />
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
