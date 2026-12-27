import type { ComponentProps, ReactNode } from "react";
import { tv } from "tailwind-variants";
import type { RailItem } from "../../lib/rail/rail";

export const coverRailStyles = tv({
  slots: {
    root: "relative isolate flex w-full flex-col items-center gap-4",
    stage: "group/rail relative w-full touch-pan-y select-none overflow-hidden outline-none",
    rail: "absolute left-1/2 [transform-style:preserve-3d]",
    card: "absolute top-0 left-0 rounded-(--cover-radius) outline-none [transform-style:preserve-3d] will-change-transform group-focus-visible/rail:data-front:shadow-focus-ring",
    strip: "absolute overflow-hidden will-change-transform",
    face: "relative overflow-hidden rounded-(--cover-radius) border border-border bg-muted",
    image: "pointer-events-none block size-full object-cover",
    content: "size-full overflow-hidden bg-surface",
    fade: "pointer-events-none absolute inset-0 bg-background opacity-(--cover-fade)",
    band: "pointer-events-none absolute inset-x-0 bottom-0 bg-surface px-3 py-2 font-medium text-foreground text-sm",
    open: "absolute inset-0 cursor-pointer rounded-(--cover-radius) outline-none focus-visible:shadow-focus-ring",
    // The picture upside down under itself, as on a polished floor.
    mirror:
      "pointer-events-none absolute inset-x-0 top-full mt-1 h-2/5 overflow-hidden rounded-t-(--cover-radius) [mask-image:linear-gradient(to_bottom,black,transparent_90%)]",
    mirrored: "block w-full -scale-y-100 object-cover",
    words: "grid justify-items-center px-6 text-center",
    // All in one place, so changing the words never moves what is under them.
    caption: [
      "invisible col-start-1 row-start-1 m-0 font-medium text-base text-foreground opacity-0",
      "transition-[opacity,visibility] duration-(--duration-fast) ease-standard motion-reduce:transition-none",
      // The old words go before the new ones come.
      "data-front:visible data-front:opacity-100 data-front:delay-(--duration-fast) data-front:duration-(--duration-base)",
    ],
    controls: "flex items-center justify-center gap-3",
    status: "sr-only",
    view: "gap-3",
    shown: "max-h-[70vh] w-full rounded-lg object-contain",
  },
  variants: {
    still: { true: { caption: "transition-none" } },
  },
});

/** One card of the rail. */
export interface CoverRailItem extends RailItem {
  /** Anything else to show in place of the picture, such as a book's cover drawn in code. */
  content?: ReactNode;
}

export interface CoverRailProps extends Omit<ComponentProps<"section">, "children" | "onChange"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "record-shelf"
   */
  preset?: "record-shelf" | "river-bend" | "polished-floor" | "hammock" | "slide-show";
  /** The cards, in order. */
  items: readonly CoverRailItem[];
  /** What the cards are, for screen readers. */
  label?: string;
  /**
   * How the cards stand: on a straight shelf, or along an arc.
   * @default "flat"
   */
  shape?: "flat" | "curved";
  /**
   * curved: how far the rail bends. Its ends hang down above 0 and rise below 0.
   * @default 3
   */
  bend?: number;
  /**
   * How wide a card is, in px.
   * @default 184
   */
  cardWidth?: number;
  /**
   * The shape of a card.
   * @default "square"
   */
  aspect?: "square" | "portrait" | "landscape";
  /**
   * The space beside the middle card, in px.
   * @default 24
   */
  gap?: number;
  /**
   * The corners of a card, in px.
   * @default 14
   */
  radius?: number;
  /**
   * curved: how far the cards ripple while they pass, 0 to 1.
   * @default 0
   */
  wave?: number;
  /**
   * It always comes to rest with a card in the middle.
   * @default true
   */
  snap?: boolean;
  /**
   * It goes on to the next card by itself, and from the last back to the first.
   * @default false
   */
  autoplay?: boolean;
  /**
   * autoplay: how long each card stays in the middle, in seconds.
   * @default 3
   */
  interval?: number;
  /**
   * A click on the middle card opens it in a dialog.
   * @default false
   */
  openOnClick?: boolean;
  /**
   * Which cards show their words: the middle one under the rail, or all of them on the cards.
   * @default "front"
   */
  captions?: "front" | "all" | "none";
  /**
   * How far the ends of the rail fade out, as a share of its width.
   * @default 0.12
   */
  edgeFade?: number;
  /**
   * flat: how strongly the cards mirror in the floor under them, 0 to 1.
   * @default 0
   */
  reflection?: number;
  /**
   * The card in the middle at the start, from 0.
   * @default 0
   */
  defaultIndex?: number;
  /** Called with a card's number, from 0, when it comes to the middle. */
  onChange?: (index: number) => void;
}
