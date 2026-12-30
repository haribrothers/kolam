import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

export const blockPrintStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full select-none",
  },
});

export interface BlockPrintProps extends Omit<ComponentProps<"div">, "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "kalamkari"
   */
  preset?: "kalamkari" | "garden-buta" | "temple-lotus" | "indigo-vat";
  /** The block: a curled mango, a flower on its stem, or a lotus. */
  motif?: "paisley" | "buta" | "lotus";
  /** How wide a motif is, in px. */
  size?: number;
  /** The space between motifs, as a share of their size. */
  gap?: number;
  /** How uneven the ink is. */
  wear?: number;
  /** The first block's ink: a theme colour, or any CSS colour. */
  color?: ColorToken | CssColor;
  /** The second block's ink, which fills the first. */
  color2?: ColorToken | CssColor;
  /** How strong the print is. */
  strength?: number;
  /** How fast it stamps. */
  speed?: number;
  /** Plays the stamping once on a page in a session, then shows it finished. `false` plays it on every visit. */
  once?: boolean;
  /** How far the print is softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the print takes to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything it looks like and does, with every prop filled in. */
export type BlockPrintLook = Required<
  Pick<
    BlockPrintProps,
    "motif" | "size" | "gap" | "wear" | "color" | "color2" | "strength" | "speed" | "once"
  >
>;
