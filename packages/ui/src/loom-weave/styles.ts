import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

export const loomWeaveStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full select-none",
  },
});

export interface LoomWeaveProps extends Omit<ComponentProps<"div">, "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "madras-check"
   */
  preset?: "madras-check" | "kanchi-silk" | "indigo-khadi" | "temple-blanket";
  /** How the threads cross: one over one, in slanting lines, or in diamonds. */
  weave?: "plain" | "twill" | "diamond";
  /** How thick a thread is, in px. */
  size?: number;
  /** The threads' main colour: a theme colour, or any CSS colour. */
  color?: ColorToken | CssColor;
  /** The second colour it runs into. */
  color2?: ColorToken | CssColor;
  /** The third colour. */
  color3?: ColorToken | CssColor;
  /** How strong the cloth is. */
  strength?: number;
  /** How fast it weaves. */
  speed?: "normal" | "slow" | "fast";

  /** How far the cloth is softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the cloth takes to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything it looks like and does, with every prop filled in. */
export type LoomWeaveLook = Required<
  Pick<LoomWeaveProps, "weave" | "size" | "color" | "color2" | "color3" | "strength" | "speed">
>;
