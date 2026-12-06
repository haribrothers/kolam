import { Badge } from "@internal/ui/components/badge";
import { Button } from "@internal/ui/components/button";
import { focusRing } from "@internal/ui/system/control";
import Link from "next/link";
import { homeLinks, type ShowcaseItem } from "./content";
import { ArrowRightIcon } from "./icons";
import { Thumbnail } from "./thumbnails";

// A loop is 25 loop cycles of the motion scale: 40 s at the default.
const keyframes = `
@keyframes kolam-marquee-start { from { transform: translateX(0) } to { transform: translateX(-50%) } }
@keyframes kolam-marquee-end { from { transform: translateX(-50%) } to { transform: translateX(0) } }
`;

function MarqueeCard({ item, copy }: { item: ShowcaseItem; copy: boolean }) {
  return (
    <li className="w-[calc(50vw-1.75rem)] shrink-0 sm:w-72">
      <Link
        href={item.href}
        data-slot="marquee-card"
        className={`flex flex-col gap-3 rounded-card border border-border bg-surface p-2.5 transition-colors duration-(--duration-fast) ease-standard hover:border-input-hover ${focusRing}`}
        tabIndex={copy ? -1 : undefined}
      >
        <div className="h-32 sm:h-40">
          <Thumbnail kind={item.thumbnail} />
        </div>
        <span
          data-slot="card-label"
          className="flex items-center gap-2 px-1 pb-1 font-medium text-foreground text-sm"
        >
          {item.label}
          {item.isNew ? <Badge variant="accent">New</Badge> : null}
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
  const animation =
    direction === "start"
      ? "motion-safe:animate-[kolam-marquee-start_calc(var(--duration-loop)*25)_linear_infinite]"
      : "motion-safe:animate-[kolam-marquee-end_calc(var(--duration-loop)*25)_linear_infinite]";
  return (
    <div
      data-slot="marquee-row"
      data-direction={direction}
      className="group/row motion-reduce:overflow-x-auto motion-safe:overflow-hidden motion-safe:[mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]"
    >
      <div
        data-slot="marquee-track"
        className={`flex w-max gap-4 px-5 py-1 group-hover/row:[animation-play-state:paused] group-focus-within/row:[animation-play-state:paused] md:px-6 ${animation}`}
      >
        <ul className="flex gap-4">
          {items.map((item) => (
            <MarqueeCard key={item.label} item={item} copy={false} />
          ))}
        </ul>
        <ul aria-hidden="true" inert className="flex gap-4 motion-reduce:hidden">
          {items.map((item) => (
            <MarqueeCard key={item.label} item={item} copy />
          ))}
        </ul>
      </div>
    </div>
  );
}

/** "Start from a whole app.": two rows of blocks and templates moving in opposite directions. */
export function BlocksMarquee({ rows }: { rows: [ShowcaseItem[], ShowcaseItem[]] }) {
  return (
    <section aria-labelledby="blocks-title" className="border-border border-t py-16 md:py-22">
      <style href="kolam-home-marquee" precedence="default">
        {keyframes}
      </style>
      <div className="mx-auto mb-8 flex max-w-page items-end justify-between gap-6 px-5 md:px-6">
        <div className="flex flex-col gap-2">
          <p className="code-sm text-accent-text">Blocks · templates</p>
          <h2
            id="blocks-title"
            className="font-semibold text-[2rem] text-foreground leading-[1.15] tracking-[-0.02em] md:text-[2.5rem]"
          >
            Start from a whole app.
          </h2>
        </div>
        <Button
          variant="outline"
          size="lg"
          endIcon={<ArrowRightIcon />}
          className="max-md:hidden"
          render={<Link href={homeLinks.blocks} />}
        >
          Browse all blocks
        </Button>
      </div>
      <div className="flex flex-col gap-4">
        <MarqueeRow items={rows[0]} direction="start" />
        <MarqueeRow items={rows[1]} direction="end" />
      </div>
      <div className="mt-8 px-5 md:hidden">
        <Button
          variant="outline"
          size="lg"
          endIcon={<ArrowRightIcon />}
          className="w-full"
          render={<Link href={homeLinks.blocks} />}
        >
          Browse all blocks
        </Button>
      </div>
    </section>
  );
}
