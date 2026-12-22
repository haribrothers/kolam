import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";

export const focusGridStyles = tv({
  slots: {
    root: [
      "relative isolate grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,max(12rem,(100%-(var(--k-columns)-1)*1rem)/var(--k-columns))),1fr))]",
      // Crossing the gap between two cards doesn't blink: they wait a moment before coming back.
      "[&>*]:transition-[opacity,filter] [&>*]:duration-(--duration-base) [&:not(:has(>:is(:hover,:focus-within,[data-state-hover])))>*]:delay-(--stagger) [&>*]:ease-standard",
      "data-still:[&>*]:transition-none motion-reduce:[&>*]:transition-none",
    ],
    // Takes the colour out of everything under it but a soft circle.
    veil: [
      "!m-0 !absolute pointer-events-none inset-0 z-1 opacity-0 [--k-veil:grayscale(1)] backdrop-filter-[var(--k-veil)] data-on:opacity-100",
      "[mask:radial-gradient(circle_var(--k-reveal)_at_var(--k-x,50%)_var(--k-y,50%),transparent_35%,black)]",
      "contrast-more:hidden forced-colors:hidden [[data-theme=high-contrast]_&]:hidden",
    ],
  },
  variants: {
    // Only a card that is neither under the pointer nor holds focus steps back, and in high
    // contrast none does.
    dimStyle: {
      fade: {
        root: "contrast-more:[--k-dim:1] forced-colors:[--k-dim:1] [[data-theme=high-contrast]_&]:[--k-dim:1] [&:has(>:is(:hover,:focus-within,[data-state-hover]))>:not(:hover,:focus-within,[data-state-hover])]:opacity-(--k-dim)",
      },
      greyscale: {},
    },
    reveal: {
      card: {},
      pointer: { root: "[&>:focus-within]:z-2 [&>*]:relative" },
    },
  },
  compoundVariants: [
    {
      dimStyle: "greyscale",
      reveal: "card",
      class: {
        root: "[--k-grey:1] contrast-more:[--k-grey:0] forced-colors:[--k-grey:0] [[data-theme=high-contrast]_&]:[--k-grey:0] [&:has(>:is(:hover,:focus-within,[data-state-hover]))>:not(:hover,:focus-within,[data-state-hover])]:[filter:grayscale(var(--k-grey))]",
      },
    },
  ],
});

export interface FocusGridProps extends ComponentProps<"div"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "quiet-company"
   */
  preset?: "quiet-company" | "gallery-hush" | "old-prints" | "torch-walk";
  /**
   * How the other cards step back: they fade, or lose their colour.
   * @default "fade"
   */
  dimStyle?: "fade" | "greyscale";
  /**
   * fade: the opacity the other cards keep, 0 to 1.
   * @default 0.6
   */
  dim?: number;
  /**
   * greyscale: what keeps its colour, the whole card or a soft circle round the pointer.
   * @default "card"
   */
  reveal?: "card" | "pointer";
  /**
   * greyscale by the pointer: how far the circle reaches, in px.
   * @default 180
   */
  revealSize?: number;
  /**
   * The most cards in a row. Fewer fit on a narrow screen.
   * @default 3
   */
  columns?: number;
}
