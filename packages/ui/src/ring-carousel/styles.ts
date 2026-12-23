import type { ComponentProps, ReactNode } from "react";
import { tv } from "tailwind-variants";
import type { RailItem } from "../../lib/rail/rail";
import type { ColorToken, CssColor } from "../../system/color";

export const ringCarouselStyles = tv({
  slots: {
    root: "relative isolate flex w-full flex-col items-center gap-4",
    // The ring runs out softly at both sides instead of being cut off.
    stage: [
      "group/ring relative w-full touch-pan-y select-none overflow-hidden outline-none",
      "[mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]",
    ],
    ring: "absolute left-1/2 [transform-style:preserve-3d]",
    card: "absolute top-0 left-0 rounded-(--ring-radius) outline-none [transform-style:preserve-3d] will-change-transform group-focus-visible/ring:data-front:shadow-focus-ring",
    strip: "absolute overflow-hidden",
    face: "relative size-full overflow-hidden rounded-(--ring-radius) bg-muted",
    picture: "relative size-full overflow-hidden",
    image: "pointer-events-none block size-full object-cover",
    content: "size-full overflow-hidden bg-surface",
    fade: "pointer-events-none absolute inset-0 rounded-[inherit] opacity-(--ring-fade)",
    shade:
      "pointer-events-none absolute inset-0 rounded-[inherit] bg-media-ground opacity-(--ring-shade)",
    // An opaque band above the fade, so its words stay readable on any picture.
    caption:
      "pointer-events-none absolute inset-x-0 bottom-0 bg-surface px-3 py-2 font-medium text-foreground text-sm",
    controls: "flex items-center justify-center gap-3",
    status: "sr-only",
  },
  variants: {
    drag: { true: { stage: "cursor-grab active:cursor-grabbing" } },
    frame: {
      thin: { face: "border border-border" },
      // Pulli dots all round, as at the edge of a kolam.
      dots: {
        face: "bg-surface bg-[radial-gradient(circle,var(--accent)_0_1.6px,transparent_2.2px)] bg-[position:5px_5px] bg-size-[10px_10px] p-2.5",
        picture: "rounded-[max(2px,calc(var(--ring-radius)-5px))]",
      },
      none: {},
    },
    captions: {
      front: {
        caption:
          "opacity-(--ring-front) transition-opacity duration-(--duration-base) ease-standard motion-reduce:transition-none",
      },
      all: {},
      none: {},
    },
    small: { true: { caption: "px-2 py-1.5 text-xs" } },
    still: { true: { caption: "transition-none" } },
  },
});

/** One card of the ring. */
export interface RingCarouselItem extends RailItem {
  /** Anything else to show in place of the picture, such as a customer's words. */
  content?: ReactNode;
}

export interface RingCarouselProps
  extends Omit<ComponentProps<"section">, "children" | "onChange" | "draggable"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "gallery-drum"
   */
  preset?: "gallery-drum" | "garland" | "temple-car" | "courtyard" | "thoranam";
  /** The cards, in order. After the last comes the first. */
  items: readonly RingCarouselItem[];
  /** What the cards are, for screen readers. */
  label?: string;
  /**
   * How the cards stand: facing out from a drum, facing you all the way round like the flowers of
   * a garland, on a wheel that turns from top to bottom, or facing in with you in the middle of the
   * courtyard.
   * @default "drum"
   */
  shape?: "drum" | "garland" | "wheel" | "courtyard";
  /**
   * How wide a card is, in px.
   * @default 196
   */
  cardWidth?: number;
  /**
   * The shape of a card.
   * @default "square"
   */
  aspect?: "square" | "portrait" | "landscape";
  /**
   * The space between two cards, in px.
   * @default 24
   */
  gap?: number;
  /**
   * How far the pictures bend with the ring: 0 is flat, 1 lies on the ring itself.
   * @default 0
   */
  bend?: number;
  /**
   * How far the camera looks down on the ring, or up at it below 0, in degrees.
   * @default 6
   */
  tilt?: number;
  /**
   * How far away the camera is, in px: nearer looks deeper.
   * @default 1100
   */
  depth?: number;
  /**
   * The corners of a card, in px.
   * @default 14
   */
  radius?: number;
  /**
   * What it does by itself: drift on, step from card to card, or nothing.
   * @default "drift"
   */
  autoplay?: "drift" | "step" | "off";
  /**
   * drift: how fast it turns, in degrees a second.
   * @default 8
   */
  speed?: number;
  /**
   * step: how long each card stays in front, in seconds.
   * @default 3
   */
  interval?: number;
  /**
   * Which way the cards go by themselves. In right-to-left text it is the other way round.
   * @default "left"
   */
  direction?: "left" | "right";
  /**
   * It waits while the pointer is over it.
   * @default true
   */
  pauseOnHover?: boolean;
  /**
   * How far a throw carries, 0 to 1.
   * @default 0.6
   */
  momentum?: number;
  /**
   * It always comes to rest with a card in front.
   * @default true
   */
  snap?: boolean;
  /**
   * A click brings a card to the front.
   * @default true
   */
  focusOnClick?: boolean;
  /**
   * It turns with a drag, a throw or a sideways scroll.
   * @default true
   */
  draggable?: boolean;
  /**
   * How far the cards lean and stretch while the ring turns fast, 0 to 1.
   * @default 0.2
   */
  stretch?: number;
  /**
   * How far the pictures move inside their cards as they pass, 0 to 1.
   * @default 0.3
   */
  parallax?: number;
  /**
   * How far the cards fade toward the back, 0 to 1.
   * @default 0.5
   */
  depthFade?: number;
  /**
   * drum and wheel: how dark the inside of the ring is, 0 to 1.
   * @default 0.5
   */
  innerShade?: number;
  /**
   * Which cards show their words.
   * @default "front"
   */
  captions?: "front" | "all" | "none";
  /**
   * What goes round each card: a thin line, pulli dots or nothing.
   * @default "thin"
   */
  frame?: "thin" | "dots" | "none";
  /**
   * What the cards fade into: `background`, another theme colour or any CSS colour.
   * @default "background"
   */
  fadeColor?: "background" | ColorToken | CssColor;
  /**
   * How the ring comes in: it draws together, the cards rise one after another, or it spins up to
   * its first card.
   * @default "gather"
   */
  intro?: "gather" | "rise" | "spin" | "none";
  /**
   * The card in front at the start, from 0.
   * @default 0
   */
  defaultIndex?: number;
  /** Called with a card's number, from 0, when it comes to the front. */
  onChange?: (index: number) => void;
}
