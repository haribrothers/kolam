import type { ComponentProps, ReactNode, Ref } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

/** A point the petals burst from: a place on the page, an element's centre, or an event's control. */
export type BurstPoint = { x: number; y: number } | Element | { currentTarget: EventTarget | null };

/** The burst's root, with what plays it. */
export type PetalBurstHandle = HTMLDivElement & {
  /**
   * Bursts petals once from `point`: a place on the page in px (`clientX`, `clientY`), the centre
   * of an element, or the centre of the control an event came from. Without one, from the centre
   * of its box.
   */
  burst(point?: BurstPoint): void;
};

/** The colour sets of the `palette` prop. */
export const petalPalettes = {
  festival: ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5", "accent"],
  marigold: ["chart-1", "chart-5", "accent"],
  jasmine: ["foreground", "accent"],
} as const satisfies Record<string, readonly ColorToken[]>;

export const petalBurstStyles = tv({
  slots: {
    root: "relative",
    layer: "pointer-events-none absolute inset-0 z-10 overflow-visible",
    petal:
      "absolute top-0 left-0 block h-[11px] w-[7px] rounded-[50%_50%_50%_50%/60%_60%_40%_40%] will-change-transform",
  },
});

export interface PetalBurstProps extends Omit<ComponentProps<"div">, "ref" | "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "festival"
   */
  preset?: "festival" | "marigold-shower" | "jasmine-puff" | "fountain";
  /** How many petals burst: 8 to 48. */
  count?: number;
  /** The colour set the petals take. */
  palette?: "festival" | "marigold" | "jasmine";
  /** The colours, theme tokens or colours of your own. Set, they win over `palette`. */
  colors?: readonly (ColorToken | CssColor)[];
  /** How wide the burst opens, in degrees: 90 is a narrow fountain, 360 a full ring. */
  spread?: number;
  /** How far the petals fly before they fall, in px: 40 to 200. */
  power?: number;
  /** What the petals burst over, such as the card a success happened in. */
  children?: ReactNode;
  ref?: Ref<PetalBurstHandle>;
}
