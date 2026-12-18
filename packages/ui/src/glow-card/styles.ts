import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

export const glowCardStyles = tv({
  slots: {
    root: [
      "group/glow relative isolate overflow-hidden rounded-card border border-border bg-surface",
      // The glow, centred until the pointer moves it: the glow colour mixed down to its
      // intensity, fading out at the glow size.
      "before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:content-['']",
      "before:[background-image:radial-gradient(circle_at_var(--k-x,50%)_var(--k-y,50%),var(--k-glow),transparent_var(--k-glow-size))]",
      "before:opacity-0 before:transition-opacity before:duration-(--duration-base) before:ease-standard",
      // It shows under the pointer and while focus is inside, so the keyboard sees it too.
      "hover:before:opacity-100 focus-within:before:opacity-100",
    ],
  },
});

/** The glow's strength is kept to this range, so text on the card keeps 4.5:1. */
export const glowIntensity = { min: 0.1, max: 0.35 } as const;

export interface GlowCardProps extends ComponentProps<"div"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "lamp"
   */
  preset?: "lamp" | "ember" | "moonrise";
  /** How far the glow reaches, as a percentage of the card: 30 to 90. */
  glowSize?: number;
  /** How strong the glow is at its centre: 0.1 to 0.35. */
  intensity?: number;
  /** The colour of the glow: a theme colour, or any CSS colour. */
  glow?: ColorToken | CssColor;
}
