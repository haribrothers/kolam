import type { ComponentProps, ReactNode } from "react";
import { tv } from "tailwind-variants";

export const horizontalScrollStyles = tv({
  slots: {
    // Widths are shares of it, so the way to scroll is right before any script runs.
    root: "w-full [container-type:inline-size]",
    // --scroll-view is the height of what scrolls it, once the page is live.
    track:
      "[--row-view:var(--scroll-view,100svh)] [--row-panel:min(100cqw-2*var(--row-gap),max(var(--row-share)*1cqw,9rem))]",
    stage: "relative outline-none focus-visible:shadow-focus-ring",
    row: "m-0 flex list-none p-0 [--row-way:-1] rtl:[--row-way:1]",
    panel: "min-w-0",
    line: "absolute inset-x-(--row-gap) bottom-[6%] h-0.5 overflow-hidden rounded-pill bg-border",
    fill: "block size-full rounded-pill bg-accent [--line-from:-100%] rtl:[--line-from:100%] [transform:translateX(var(--line-from))]",
  },
  variants: {
    still: {
      true: { row: "flex-col gap-(--row-gap) px-(--row-gap)" },
      false: {
        track:
          "h-[calc(var(--row-view)+var(--row-pace)*(var(--row-panel)*var(--row-count)+var(--row-gap)*(var(--row-count)+1)-100cqw))] min-h-(--row-view)",
        // Clipped, not hidden: a box that hides its overflow would scroll by itself on focus.
        stage: "sticky top-0 flex h-(--row-view) items-center overflow-clip",
        row: "w-max gap-(--row-gap) px-(--row-gap)",
        panel: "w-(--row-panel) shrink-0",
      },
    },
  },
});

export interface HorizontalScrollProps extends Omit<ComponentProps<"section">, "children"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "train-window"
   */
  preset?: "train-window" | "shop-street" | "museum-wall" | "loom-cards";
  /** The panels, in order. */
  children: ReactNode;
  /** What the panels are, for screen readers. */
  label?: string;
  /**
   * The space between panels and at the ends of the row, in px.
   * @default 24
   */
  gap?: number;
  /**
   * How wide a panel is, in percent of the row's view.
   * @default 68
   */
  panelWidth?: number;
  /**
   * How much smaller a panel is as it comes in and goes out at the sides, 0 to 0.4.
   * @default 0
   */
  recede?: number;
  /**
   * Shows a thin line with how far along the row is.
   * @default true
   */
  progress?: boolean;
  /**
   * How far the page scrolls for each px the row moves.
   * @default 1
   */
  pace?: number;
}
