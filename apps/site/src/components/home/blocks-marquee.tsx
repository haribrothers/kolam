import { Badge } from "@internal/ui/components/badge";
import { Button } from "@internal/ui/components/button";
import { focusRing } from "@internal/ui/system/control";
import Link from "next/link";
import { blocksSection, homeLinks, type ShowcaseItem } from "./content";
import { ArrowRightIcon } from "./icons";
import { MotionScope } from "./motion";
import { eyebrow, section, sectionLead, sectionTitle, wrap } from "./styles";
import { Thumbnail } from "./thumbnails";

function MarqueeCard({ item, copy }: { item: ShowcaseItem; copy: boolean }) {
  return (
    <li className="w-55 shrink-0 md:w-70">
      <Link
        href={item.href}
        data-slot="marquee-card"
        className={`grid gap-3 rounded-2xl border border-border bg-background-sunken px-2.5 pt-2.5 pb-3.5 transition-[border-color,translate] duration-(--duration-fast) ease-standard hover:-translate-y-0.5 hover:border-input-hover motion-reduce:transition-none ${focusRing}`}
        tabIndex={copy ? -1 : undefined}
      >
        <div aria-hidden="true" className="relative">
          <Thumbnail kind={item.thumbnail} />
          {item.isNew ? (
            <Badge variant="accent" size="sm" className="absolute end-2.5 top-2.5">
              New
            </Badge>
          ) : null}
        </div>
        <span className="flex items-baseline justify-between gap-3 px-1">
          <span data-slot="card-label" className="font-semibold text-[0.9375rem] text-foreground">
            {item.label}
          </span>
          <span data-slot="card-kind" className="text-[0.8125rem] text-muted-foreground">
            {item.kind}
          </span>
        </span>
      </Link>
    </li>
  );
}

/**
 * One row of cards. With motion allowed it scrolls continuously and pauses while hovered or
 * focused; the copy that makes the loop seamless is hidden from assistive technology. With reduced
 * motion the row stands still and scrolls sideways by hand.
 */
function MarqueeRow({ items, direction }: { items: ShowcaseItem[]; direction: "start" | "end" }) {
  if (items.length === 0) return null;
  // A lap, in loop cycles: 60 s on a wide screen, 50 s and 60 s on a phone.
  const laps = direction === "start" ? "[--laps:31.25] md:[--laps:37.5]" : "[--laps:37.5]";
  // Each list ends with one gap, so half the track is exactly one list and the loop has no jump.
  const list = "flex gap-4 pe-4";
  return (
    <div
      data-slot="marquee-row"
      data-direction={direction}
      className="home-marquee-row motion-safe:overflow-hidden motion-reduce:overflow-x-auto"
    >
      <div
        data-slot="marquee-track"
        data-direction={direction}
        className={`home-marquee flex w-max py-1 ${laps}`}
      >
        <ul className={list}>
          {items.map((item) => (
            <MarqueeCard key={item.label} item={item} copy={false} />
          ))}
        </ul>
        <ul aria-hidden="true" inert className={`${list} motion-reduce:hidden`}>
          {items.map((item) => (
            <MarqueeCard key={item.label} item={item} copy />
          ))}
        </ul>
      </div>
    </div>
  );
}

function BrowseBlocks({ className }: { className: string }) {
  return (
    <Button
      variant="outline"
      size="lg"
      endIcon={<ArrowRightIcon />}
      className={className}
      render={<Link href={homeLinks.blocks} />}
    >
      Browse all blocks
    </Button>
  );
}

/** "Start from a whole app.": two rows of blocks and templates moving in opposite directions. */
export function BlocksMarquee({ rows }: { rows: [ShowcaseItem[], ShowcaseItem[]] }) {
  return (
    <MotionScope
      as="section"
      aria-labelledby="blocks-title"
      className={`${section} overflow-hidden px-0! md:px-0!`}
    >
      <div className="px-4 md:px-6">
        <div className={`${wrap} flex items-end justify-between gap-6`}>
          <div>
            <p className={eyebrow}>{blocksSection.eyebrow}</p>
            <h2 id="blocks-title" className={sectionTitle}>
              {blocksSection.title}
            </h2>
            <p className={sectionLead}>{blocksSection.lead}</p>
          </div>
          <BrowseBlocks className="shrink-0 max-md:hidden" />
        </div>
      </div>
      <div className="home-marquee-fade mt-10 grid gap-4 md:mt-12">
        <MarqueeRow items={rows[0]} direction="start" />
        <MarqueeRow items={rows[1]} direction="end" />
      </div>
      <div className="mt-8 px-4 md:hidden">
        <BrowseBlocks className="w-full" />
      </div>
    </MotionScope>
  );
}
