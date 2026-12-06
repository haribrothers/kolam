import { Button } from "@internal/ui/components/button";
import { focusRing } from "@internal/ui/system/control";
import Link from "next/link";
import { homeLinks, type ShowcaseItem } from "./content";
import { ArrowRightIcon } from "./icons";
import { MotionScope } from "./motion";
import { eyebrow, sectionTitle } from "./styles";
import { Thumbnail } from "./thumbnails";

function MarqueeCard({ item, copy }: { item: ShowcaseItem; copy: boolean }) {
  return (
    <li className="w-55 shrink-0 md:w-[16.875rem]">
      <Link
        href={item.href}
        data-slot="marquee-card"
        className={`flex flex-col gap-2 rounded-2xl border border-border bg-surface px-2 pt-2 pb-3 transition-colors duration-(--duration-fast) ease-standard hover:border-input-hover motion-reduce:transition-none md:gap-2.5 md:px-2.5 md:pt-2.5 md:pb-3.5 ${focusRing}`}
        tabIndex={copy ? -1 : undefined}
      >
        <div
          aria-hidden="true"
          className="h-[8.125rem] overflow-hidden rounded-lg border border-border md:h-40"
        >
          <Thumbnail kind={item.thumbnail} />
        </div>
        <span data-slot="card-label" className="px-1 font-medium text-foreground text-sm">
          {item.label}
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
  // A lap, in loop cycles: 70 s and 84 s on a wide screen, 50 s and 60 s on a phone.
  const laps =
    direction === "start" ? "[--laps:31.25] md:[--laps:43.75]" : "[--laps:37.5] md:[--laps:52.5]";
  // Each list ends with one gap, so half the track is exactly one list and the loop has no jump.
  const list = "flex gap-3 pe-3 md:gap-3.5 md:pe-3.5";
  return (
    <div
      data-slot="marquee-row"
      data-direction={direction}
      className="home-marquee-row py-1 motion-safe:overflow-hidden motion-reduce:overflow-x-auto"
    >
      <div
        data-slot="marquee-track"
        data-direction={direction}
        className={`home-marquee flex w-max ${laps}`}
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
      className="flex flex-col gap-6 overflow-hidden py-14 md:gap-10 md:py-22"
    >
      <div className="px-5 md:px-6">
        <div className="mx-auto flex max-w-page items-end justify-between gap-6">
          <div className="flex flex-col gap-2.5 md:gap-3">
            <p className={eyebrow}>Blocks · templates</p>
            <h2 id="blocks-title" className={sectionTitle}>
              Start from a whole app.
            </h2>
          </div>
          <BrowseBlocks className="max-md:hidden" />
        </div>
      </div>
      <div className="home-marquee-fade flex flex-col gap-1 md:gap-1.5">
        <MarqueeRow items={rows[0]} direction="start" />
        <MarqueeRow items={rows[1]} direction="end" />
      </div>
      <div className="px-5 md:hidden">
        <BrowseBlocks className="w-full" />
      </div>
    </MotionScope>
  );
}
