import type { ReactNode } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";
import type { CardProps } from "../card";

export const edgeGlowStyles = tv({
  slots: {
    root: "group/edge",
    // The ring over the card's border: everything but the border is masked away.
    ring: [
      "pointer-events-none absolute z-2 rounded-[inherit] p-[max(var(--k-thick),var(--card-border-width,var(--border-width-surface,1px)))]",
      "[mask:linear-gradient(black,black)_content-box_exclude,linear-gradient(black,black)]",
    ],
    light: [
      "absolute inset-0 rounded-[inherit] opacity-(--k-on,0) transition-opacity duration-(--duration-base) ease-standard",
      "bg-[radial-gradient(circle_var(--k-size)_at_var(--k-x,50%)_var(--k-y,0px),var(--k-glow),color-mix(in_oklab,var(--k-glow)_45%,transparent)_38%,transparent)]",
      "group-data-still/edge:transition-none",
    ],
    // A softer light that falls in from the border and fades away with no edge of its own.
    bloom: [
      "p-0 [&>*]:opacity-[calc(var(--k-on,0)*0.2)]",
      "[mask:linear-gradient(to_right,black,transparent_1.75rem_calc(100%-1.75rem),black),linear-gradient(black,transparent_1.75rem_calc(100%-1.75rem),black)]",
    ],
    surface: "pointer-events-none absolute inset-0 z-2 overflow-hidden rounded-[inherit]",
    pulse: [
      "absolute top-0 left-0 size-0 opacity-0",
      "before:-translate-1/2 before:absolute before:size-(--k-pulse) before:rounded-full before:content-['']",
      "before:bg-[radial-gradient(closest-side,transparent_64%,var(--k-glow)_90%,transparent)]",
    ],
    outline: "pointer-events-none absolute inset-0 -z-1 size-full overflow-visible",
    glowing: [
      "pointer-events-none absolute inset-0 z-2 size-full overflow-visible fill-none stroke-(--k-glow) opacity-(--k-on,0)",
      "transition-opacity duration-(--duration-base) ease-standard group-data-still/edge:transition-none",
      "[mask:radial-gradient(circle_var(--k-size)_at_var(--k-x,50%)_var(--k-y,0px),black,color-mix(in_srgb,black_45%,transparent)_38%,transparent)]",
    ],
    // Flush with the card's top, whether or not the card's own link comes before it.
    art: [
      "-mx-(--card-pad) overflow-hidden first:-mt-(--card-pad) first:rounded-t-[inherit]",
      "[[data-slot=card-link]+&]:-mt-(--card-pad) [[data-slot=card-link]+&]:rounded-t-[inherit]",
    ],
  },
});

/** An arch like a temple doorway's, as wide and as high as the card. */
export const edgeGlowArch = {
  outline:
    "M4 116V44C4 34 12 34 14 28C17 18 28 20 32 13C37 5 44 8 50 2C56 8 63 5 68 13C72 20 83 18 86 28C88 34 96 34 96 44V116Q96 118 94 118H6Q4 118 4 116Z",
  viewBox: "0 0 100 120",
} as const;

export interface EdgeGlowProps extends Omit<CardProps, "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "passing-lamp"
   */
  preset?: "passing-lamp" | "lamp-row" | "ember-hem" | "wide-dawn" | "temple-arch";
  /**
   * Shares one light with every other card that has it on, so it crosses from border to border.
   * @default false
   */
  group?: boolean;
  /**
   * What the light runs along: the card's own border, or an outline of your own.
   * @default "card"
   */
  shape?: "card" | "svg";
  /** svg: the outline as an SVG path, stretched over the card. Without it, a temple arch. */
  outline?: string;
  /** svg: the box the path is drawn in, as an SVG viewBox. */
  viewBox?: string;
  /**
   * The light: a theme colour, or any CSS colour.
   * @default "accent"
   */
  color?: ColorToken | CssColor;
  /**
   * How far the light reaches from the pointer, in px.
   * @default 240
   */
  size?: number;
  /**
   * How thick the lit border is, in px.
   * @default 1.5
   */
  thickness?: number;
  /**
   * A click or a tap sends a ring of light out across the card, and on along its neighbours' edges.
   * @default true
   */
  pulse?: boolean;
  /**
   * Artwork for the top of the card. The card has `data-playing` while it is hovered, focused or,
   * on a touch screen, in view, so the artwork can move then and rest otherwise.
   */
  art?: ReactNode;
}
