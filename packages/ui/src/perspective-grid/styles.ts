import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

/** How it moves. */
export const perspectiveGridKeyframes =
  "@keyframes kolam-floor-move{from{transform:rotateX(90deg) translateY(calc(var(--k-size)*-1))}to{transform:rotateX(90deg)}}@keyframes kolam-floor-scan{0%{opacity:0;transform:rotateX(90deg) translateY(calc(var(--perspective)*-4.3))}15%{opacity:1}75%,to{opacity:1;transform:rotateX(90deg) translateY(100%)}}";

export const perspectiveGridStyles = tv({
  slots: {
    root: "group/perspective-grid relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    side: [
      "absolute inset-x-0 bottom-0 overflow-hidden top-(--k-horizon) [perspective:var(--perspective)] [perspective-origin:50%_0%]",
      "[mask-image:linear-gradient(transparent_17%,black_60%)]",
      "data-[side=ceiling]:top-0 data-[side=ceiling]:bottom-(--k-horizon) data-[side=ceiling]:-scale-y-100",
    ],
    plane: [
      "absolute inset-x-[-250%] bottom-0 h-[calc(var(--perspective)*5)] origin-bottom [transform:rotateX(90deg)]",
      "bg-[linear-gradient(to_right,var(--k-color)_var(--k-line),transparent_0),linear-gradient(to_top,var(--k-color)_calc(var(--k-line)*1.75),transparent_0)]",
      "bg-[size:var(--k-size)_var(--k-size)] bg-[position:50%_100%]",
      "animate-[kolam-floor-move_calc(var(--duration-ambient)*var(--k-every))_linear_infinite]",
      "group-data-paused/perspective-grid:[animation-play-state:paused] group-data-still/perspective-grid:animate-none motion-reduce:animate-none",
    ],
    scan: [
      "absolute inset-x-[-250%] bottom-0 h-[calc(var(--perspective)*0.7)] origin-bottom opacity-0 [transform:rotateX(90deg)]",
      "bg-[linear-gradient(to_top,transparent,color-mix(in_oklab,var(--k-glow)_60%,transparent)_35%,transparent)]",
      "animate-[kolam-floor-scan_calc(var(--duration-ambient)*0.5)_linear_infinite]",
      "group-data-paused/perspective-grid:[animation-play-state:paused] group-data-still/perspective-grid:hidden motion-reduce:hidden",
    ],
    glow: "absolute inset-x-0 top-(--k-horizon) h-[44%] -translate-y-1/2 bg-[radial-gradient(62%_50%_at_50%_50%,color-mix(in_oklab,var(--k-glow)_70%,transparent),transparent)]",
  },
});

export interface PerspectiveGridProps extends Omit<ComponentProps<"div">, "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "temple-courtyard"
   */
  preset?: "temple-courtyard" | "salt-pans" | "long-corridor" | "evening-ghat";
  /** A floor alone, or a floor and a ceiling that meet at the horizon. */
  sides?: "floor" | "both";
  /** How wide a cell is at the front, in px. */
  size?: number;
  /** How thick a line is at the front, in px. */
  lineWidth?: number;
  /** How far down the box the horizon is, as a percentage. With both sides it is in the middle. */
  horizon?: number;
  /** How strong the light at the horizon is. */
  glow?: number;
  /** Sends a soft band of light across the floor every 6 s. */
  scan?: boolean;
  /** The grid: a theme colour, or any CSS colour. */
  color?: ColorToken | CssColor;
  /** The light at the horizon, and the band. */
  glowColor?: ColorToken | CssColor;
  /** How strong the drawing is. */
  strength?: number;
  /** How fast the floor comes closer. */
  speed?: number;

  /** How far the floor is softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the floor takes to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything it looks like and does, with every prop filled in. */
export type PerspectiveGridLook = Required<
  Pick<
    PerspectiveGridProps,
    | "sides"
    | "size"
    | "lineWidth"
    | "horizon"
    | "glow"
    | "scan"
    | "color"
    | "glowColor"
    | "strength"
    | "speed"
  >
>;

/** The floor's own pace: what share of the ambient duration it takes to come one cell closer. */
export const floorPace = ({ size, speed }: Pick<PerspectiveGridLook, "size" | "speed">): number =>
  size / (480 * speed);
