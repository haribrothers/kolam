import type { ComponentProps, CSSProperties } from "react";
import { tv } from "tailwind-variants";
import { type ColorToken, type CssColor, tokenColor } from "../../system/color";

export const spectrumStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full",
    fallback: "absolute inset-0 [container-type:size]",
  },
});

/** `style` picks the look here, so the box takes its inline styles from a class instead. */
export interface SpectrumProps extends Omit<ComponentProps<"div">, "style" | "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "temple-glass"
   */
  preset?: "temple-glass" | "festival-burst" | "cut-glass" | "mica-shards" | "evening-prism";
  /** A beam through a prism, rays from one point, a wall of cut glass, or long slivers of it. */
  style?: "refract" | "burst" | "mosaic" | "shards";
  /** How wide the colours fan out; for mosaic and shards, how large the pieces are. */
  spread?: number;
  /** Where across the box the light splits, from its start to its end. */
  position?: number;
  /** How softly the colours run into each other. */
  softness?: number;
  /** The first colour of the spectrum: a theme colour, or any CSS colour. */
  color?: ColorToken | CssColor;
  /** The second colour. */
  color2?: ColorToken | CssColor;
  /** The third colour. */
  color3?: ColorToken | CssColor;
  /** The fourth colour. */
  color4?: ColorToken | CssColor;
  /** The fifth colour. */
  color5?: ColorToken | CssColor;
  /** How strong the light is. */
  strength?: number;
  /** How fast it turns. 0 stops it. */
  speed?: number;

  /** How far the light is softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the light takes to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything it looks like and does, with every prop filled in. */
export type SpectrumLook = Required<
  Pick<
    SpectrumProps,
    | "style"
    | "spread"
    | "position"
    | "softness"
    | "color"
    | "color2"
    | "color3"
    | "color4"
    | "color5"
    | "strength"
    | "speed"
  >
>;

/** The colours in use, as CSS values. */
export const spectrumColors = ({ color, color2, color3, color4, color5 }: SpectrumLook) =>
  [color, color2, color3, color4, color5].map(tokenColor);

/** The drawing held still as CSS gradients, for a browser without WebGL2. */
export const spectrumStill = (look: SpectrumLook): CSSProperties => {
  const [first, second = first, third = second] = spectrumColors(look);
  const ink = (color: string | undefined, share: number) =>
    `color-mix(in oklab, ${color} ${Math.min(100, Math.round(share * look.strength))}%, transparent)`;
  const all = spectrumColors(look);
  const at = `at ${Math.round(look.position * 100)}% 50%`;
  if (look.style === "refract") {
    const wide = 20 + look.spread * 70;
    const stops = all.map(
      (color, index) => `${ink(color, 70)} ${((index + 0.5) / all.length) * wide}deg`,
    );
    return {
      backgroundImage: `conic-gradient(from ${90 - wide / 2}deg ${at}, transparent, ${stops.join(", ")}, transparent ${wide}deg)`,
    };
  }
  const turn = look.style === "shards" ? "112deg" : "0deg";
  const size = 8 + look.spread * 24;
  return {
    backgroundImage:
      look.style === "burst"
        ? `conic-gradient(${at}, ${[...all, first].map((color, index) => ink(color, index % 2 ? 30 : 75)).join(", ")})`
        : [
            `repeating-linear-gradient(${turn}, ${all.map((color, index) => `${ink(color, 45)} ${index * size}cqh ${(index + 1) * size}cqh`).join(", ")})`,
            `linear-gradient(120deg, ${ink(third, 50)}, transparent, ${ink(second, 50)})`,
          ].join(", "),
  };
};
