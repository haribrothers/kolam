import Link from "next/link";
import type { ReactNode, Ref } from "react";
import { type BentoTile, componentHref } from "../content";
import { caption } from "../styles";

/**
 * A bento tile: its caption, then a picture of the component at work. The caption's name is the
 * tile's link, stretched over the whole tile, so the tile opens the component's docs page and Tab
 * moves tile to tile. The picture is decorative and inert: nothing inside it takes focus or is
 * read out.
 */
export function Tile({
  tile,
  pictureRef,
  playing,
  className = "",
  pictureClassName = "",
  children,
}: {
  tile: BentoTile;
  pictureRef?: Ref<HTMLDivElement>;
  /** Whether the tile's loop is playing now. */
  playing?: boolean;
  className?: string;
  pictureClassName?: string;
  children: ReactNode;
}) {
  return (
    <div
      data-slot="bento-tile"
      data-tile={tile.id}
      data-playing={playing ? "" : undefined}
      className={`group/tile relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-background-sunken transition-colors duration-(--duration-fast) ease-standard hover:border-input-hover has-[a:focus-visible]:shadow-focus-ring ${className}`}
    >
      <p className={caption.replace("relative z-1 ", "")}>
        <Link
          href={componentHref(tile.component)}
          className="outline-none before:absolute before:inset-0 before:z-30 before:content-['']"
        >
          <b>{tile.title}</b>
        </Link>{" "}
        {tile.body}
      </p>
      <div
        ref={pictureRef}
        data-slot="tile-picture"
        aria-hidden="true"
        inert
        className={`@container relative mt-5 min-h-0 shrink-0 overflow-hidden md:flex-1 ${pictureClassName}`}
      >
        {children}
      </div>
    </div>
  );
}
