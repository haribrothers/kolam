import type { ComponentProps, ReactNode, Ref } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

/** A point the bloom opens round: a place on the page, an element's centre, or an event's control. */
export type BloomPoint = { x: number; y: number } | Element | { currentTarget: EventTarget | null };

/** The rangoli's root, with what plays it. */
export type RangoliBloomHandle = HTMLDivElement & {
  /**
   * Opens the rangoli once round `point`: a place on the page in px (`clientX`, `clientY`), the
   * centre of an element, or the centre of the control an event came from, so a button's click
   * and its Enter or Space bloom alike. Without one it opens from the centre of its box.
   */
  bloom(point?: BloomPoint): void;
  /** Clears the rangoli. */
  reset(): void;
};

/** The colour sets of the `palette` prop, each one a ring's two colours after another. */
export const rangoliPalettes = {
  festival: ["accent", "chart-1", "chart-2", "chart-3", "chart-4", "chart-5"],
  marigold: ["chart-1", "accent", "chart-5", "chart-1", "accent", "chart-5"],
  peacock: ["chart-2", "chart-3", "accent", "chart-2", "chart-3", "accent"],
  chalk: ["foreground", "foreground", "foreground", "foreground", "foreground", "foreground"],
} as const satisfies Record<string, readonly ColorToken[]>;

/** How far the outer petals reach from the point, in px, by size. */
export const rangoliReach = { sm: 52, md: 84, lg: 124 } as const;

export const rangoliBloomStyles = tv({
  slots: {
    // The root is its own stacking layer and the drawing sits at its back, behind every child, so
    // petals frame a wrapped button or card and never cross its text.
    root: "relative isolate",
    layer: "pointer-events-none absolute inset-0 -z-10 overflow-visible",
    art: "absolute overflow-visible",
  },
});

export interface RangoliBloomProps extends Omit<ComponentProps<"div">, "ref" | "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "festival"
   */
  preset?: "festival" | "doorstep" | "lotus-gate" | "grand-welcome";
  /** How many rings of petals open, from the inside out: 1 to 4. */
  rings?: number;
  /** Petals in each ring: 6 to 12. */
  petals?: number;
  /** The colour set the rings take, each ring two colours of it, from the inside out. */
  palette?: "festival" | "marigold" | "peacock" | "chalk";
  /**
   * The colours in order, theme tokens or colours of your own; each ring takes the next two. Set,
   * it wins over `palette`.
   */
  colors?: readonly (ColorToken | CssColor)[];
  /** How far it reaches: 52, 84 or 124 px from the point. */
  size?: "md" | "sm" | "lg";
  /** How far each ring turns as it opens, in degrees: 0 to 45. */
  twist?: number;
  /** Pulli dots that settle between the outer petals once the rings have opened. */
  dots?: boolean;
  /** What the rangoli opens over, such as the card a success happened in. */
  children?: ReactNode;
  ref?: Ref<RangoliBloomHandle>;
}
