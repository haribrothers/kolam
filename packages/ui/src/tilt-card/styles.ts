import type { ComponentProps, ReactNode } from "react";
import { tv } from "tailwind-variants";
import { offWhenPlain } from "../../system/plain";
import type { CardProps } from "../card";

export const tiltCardStyles = tv({
  slots: {
    // Never moves: it keeps the card's place on the page and takes the pointer, so the card can't
    // tilt out from under it.
    root: "group/tilt relative [perspective:var(--perspective)]",
    tilt: "h-full [transform-style:preserve-3d] group-data-[moving]/tilt:will-change-transform",
    turn: "grid h-full grid-cols-[minmax(0,1fr)] [transform-style:preserve-3d]",
    // The card's focus ring joins its look's shadow, and tilts with it.
    face: "col-start-1 row-start-1 h-full outline-none [backface-visibility:hidden] focus-visible:[--tw-ring-shadow:var(--focus-ring)]",
    glare: [
      "pointer-events-none absolute inset-0 z-2 overflow-hidden rounded-[inherit] opacity-(--tilt-on,0)",
      // The light itself, over a faint shade on the side that turns away from it.
      "[background-image:radial-gradient(circle_at_var(--tilt-lx,50%)_var(--tilt-ly,50%),color-mix(in_oklab,var(--media-foreground)_var(--tilt-glare),transparent),transparent_var(--tilt-glare-size)),radial-gradient(circle_at_var(--tilt-lx,50%)_var(--tilt-ly,50%),transparent_30%,color-mix(in_oklab,var(--media-ground)_var(--tilt-shade),transparent)_140%)]",
      offWhenPlain,
    ],
    over: "mt-auto self-end",
    layer: "relative z-1 [transform:var(--tilt-layer-place)]",
    status: "sr-only",
  },
  variants: {
    still: {
      // With reduced motion the sides change places with a fade.
      true: { face: "transition-opacity duration-(--duration-fast)" },
      false: { turn: "transition-transform duration-(--duration-slower) ease-in-out" },
    },
    side: { front: {}, back: {} },
    shown: { true: {}, false: {} },
  },
  compoundVariants: [
    { still: false, side: "back", class: { face: "[transform:rotateY(180deg)]" } },
    { still: false, side: "back", shown: true, class: { turn: "[transform:rotateY(180deg)]" } },
    { still: true, shown: false, class: { face: "opacity-0" } },
  ],
});

export interface TiltCardProps
  extends Omit<ComponentProps<"div">, "children">,
    Pick<CardProps, "padding" | "href"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "shop-window"
   */
  preset?: "shop-window" | "palm-leaf" | "carrom-board" | "swing-door";
  /**
   * The most it tilts, in degrees, 0 to 20. The default is `--tilt-max`.
   * @default 8
   */
  maxTilt?: number;
  /**
   * How far it rises toward the reader, in px. The default is `--depth-lift`.
   * @default 24
   */
  lift?: number;
  /**
   * Which ways it tilts: every way, only sideways, or only up and down.
   * @default "both"
   */
  axis?: "both" | "sideways" | "upright";
  /**
   * How strong the white light under the pointer is, 0 to 0.35.
   * @default 0.15
   */
  glare?: number;
  /**
   * How far the light reaches, as a percentage of the card.
   * @default 65
   */
  glareSize?: number;
  /** What is on its other side. A "Turn over" button and Enter turn it. */
  back?: ReactNode;
  /**
   * The button that turns it, when it has a back.
   * @default "Turn over"
   */
  turnLabel?: string;
  /** Called with true when it turns to its back, and false when it turns to its front. */
  onTurn?: (back: boolean) => void;
  /** What the card is, for screen readers. Without it a `CardTitle` inside names it. */
  "aria-label"?: string;
  children?: ReactNode;
}

export interface TiltLayerProps extends ComponentProps<"div"> {
  /**
   * How far it floats above the card, in px, 0 to 120.
   * @default 40
   */
  depth?: number;
}
