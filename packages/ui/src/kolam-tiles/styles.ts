import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

export const kolamTilesStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full select-none",
  },
});

export interface KolamTilesProps extends ComponentProps<"div"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "courtyard"
   */
  preset?:
    | "courtyard"
    | "temple-corridor"
    | "monsoon"
    | "festival-floor"
    | "printed-floor"
    | "night-courtyard";
  /** How wide a tile is, in px: 28 to 160. */
  tileSize?: number;
  /** The space between tiles, in px. */
  gap?: number;
  /** Draws a thin line round each tile. */
  tileEdge?: boolean;
  /** Tints the tiles so the gaps show. */
  tileFill?: "none" | "subtle";
  /** Which kolams the tiles hold: the three hand-made ones, one of them, small sikku made for the seed, or all. */
  motif?: "mixed" | "lotus" | "sikku" | "wave" | "generated" | "all";
  /** How the kolams are spread over the floor. */
  variety?: "random" | "same" | "alternate";
  /** Which tiles sit a quarter turn round. */
  rotation?: "random" | "none" | "alternate";
  /** Picks the floor. The same seed always lays the same one. */
  seed?: number;
  /** The tiles' colour: a theme colour, or any CSS colour. */
  lineColor?: ColorToken | CssColor;
  /** The colour of the wave's front, or of every other tile. */
  lineColor2?: ColorToken | CssColor;
  /** Where the second colour goes: the wave's front, every other tile, or both. */
  colorUse?: "front" | "alternate" | "both";
  /** How thick the lines are, in px. */
  lineWidth?: number;
  /** How strong the floor is. */
  strength?: number;
  /** Shows the dots the lines pass round. */
  dots?: boolean;
  /** How wide a dot is, in px. */
  dotSize?: number;
  /** The path the wave takes across the floor. */
  wave?: "diagonal" | "sweep" | "ripple" | "spiral" | "scatter";
  /** How fast it moves. */
  speed?: number;
  /** About how many tiles wide the wave is: 1 to 8. */
  waveWidth?: number;
  /** What a tile does when the wave reaches it: draws again, turns as it draws, becomes another kolam, or fades and returns. */
  redraw?: "draw" | "turn" | "change" | "fade";
  /** How long the floor rests between waves, in seconds. */
  hold?: number;
  /** The floor slowly dims and brightens. */
  breathing?: boolean;
  /** The tiles under the pointer draw themselves again. */
  hoverDraw?: boolean;
  /** A click sends a wave out from where it lands. */
  clickRipple?: boolean;
  /** How far round the pointer tiles redraw, in tiles. */
  pointerRadius?: number;
  /** The floor draws itself when the background first shows. */
  drawIn?: boolean;

  /** How far the tiles are softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the tiles take to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything it looks like and does, with every prop filled in. */
export type KolamTilesLook = Required<
  Pick<
    KolamTilesProps,
    | "tileSize"
    | "gap"
    | "tileEdge"
    | "tileFill"
    | "motif"
    | "variety"
    | "rotation"
    | "seed"
    | "lineColor"
    | "lineColor2"
    | "colorUse"
    | "lineWidth"
    | "strength"
    | "dots"
    | "dotSize"
    | "wave"
    | "speed"
    | "waveWidth"
    | "redraw"
    | "hold"
    | "breathing"
    | "hoverDraw"
    | "clickRipple"
    | "pointerRadius"
    | "drawIn"
  >
>;
