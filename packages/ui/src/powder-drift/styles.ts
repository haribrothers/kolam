import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

export const powderDriftStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full",
    bowl: "absolute inset-0 rounded-card outline-focus-ring -outline-offset-4 focus-visible:outline-2",
    shake: "absolute start-4 bottom-4 z-10",
  },
  variants: {
    bowl: { true: { root: "touch-none select-none" } },
  },
});

/** `style` names the specks' look here, so the box takes its inline styles from a class instead. */
export interface PowderDriftProps extends Omit<ComponentProps<"div">, "style"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "kolam-powder"
   */
  preset?: "kolam-powder" | "marigold" | "night-sky" | "diya-sparks" | "rangoli-ring" | "bead-bowl";
  /** What each speck is drawn as. */
  style?: "powder" | "petals" | "stars" | "beads";
  /** How many specks there are: 20 to 1,500. Touch screens get half. */
  count?: number;
  /** A speck's radius in px, before `sizeVariety` and `depth`. */
  size?: number;
  /** How much the specks differ in size. */
  sizeVariety?: number;
  /** A soft halo round each speck. */
  glow?: number;
  /** How far the specks slowly brighten and dim. */
  twinkle?: number;
  /** How much nearer specks are larger, faster and softer than far ones. */
  depth?: number;
  /** Joins specks that are near each other with fine curves. */
  links?: boolean;
  /** How near two specks are joined, in px. */
  linkDistance?: number;
  /** The specks' first colour: a theme colour, or any CSS colour. */
  color1?: ColorToken | CssColor;
  /** The specks' second colour. */
  color2?: ColorToken | CssColor;
  /** The specks' third colour. */
  color3?: ColorToken | CssColor;
  /** Which speck takes which colour. */
  colorSpread?: "random" | "depth" | "pointer";
  /** How solid the specks are. */
  opacity?: number;
  /** How the specks move. "gather" forms a flower ring round the pointer; "bowl" piles them up. */
  motion?: "drift" | "fall" | "rise" | "gather" | "bowl";
  /** How fast they move. */
  speed?: number;
  /** Pushes them to one side: -1 left, 1 right. */
  wind?: number;
  /** How far they sway from side to side as they fall or rise. */
  sway?: number;
  /** How heavily they fall. */
  gravity?: number;
  /** How much beads bounce. */
  bounce?: number;
  /** The gathered ring's radius, in px. */
  ringRadius?: number;
  /** How strongly the ring draws specks in. */
  ringPull?: number;
  /** How many lobes the ring has: 0 for a plain circle, up to 12. */
  petals?: number;
  /** The ring moves by itself while the pointer is away. */
  autoMove?: boolean;
  /** Falling specks gather along the bottom edge. */
  accumulate?: boolean;
  /** What the pointer does to the specks near it. */
  pointer?: "repel" | "attract" | "parallax" | "none";
  /** How strongly it does it. */
  pointerStrength?: number;
  /** How far the pointer reaches, in px. */
  pointerRadius?: number;
  /** A click sends out a flower of specks. */
  clickBurst?: boolean;
  /** How far the specks are softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the specks take to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
  /** How the specks arrive: sprinkled from the top, gathering in from all round, or already there. */
  intro?: "sprinkle" | "gather" | "none";
}

/** Everything the specks look like and do, with every prop filled in. */
export type PowderDriftLook = Required<
  Pick<
    PowderDriftProps,
    | "style"
    | "count"
    | "size"
    | "sizeVariety"
    | "glow"
    | "twinkle"
    | "depth"
    | "links"
    | "linkDistance"
    | "color1"
    | "color2"
    | "color3"
    | "colorSpread"
    | "opacity"
    | "motion"
    | "speed"
    | "wind"
    | "sway"
    | "gravity"
    | "bounce"
    | "ringRadius"
    | "ringPull"
    | "petals"
    | "autoMove"
    | "accumulate"
    | "pointer"
    | "pointerStrength"
    | "pointerRadius"
    | "clickBurst"
    | "intro"
  >
>;
