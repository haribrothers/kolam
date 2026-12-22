import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";

export const flapBoardStyles = tv({
  slots: {
    root: "relative inline-flex max-w-full items-center gap-2",
    current: "sr-only select-none",
    // Columns of one fraction are all as wide as the widest letter any cell will show.
    board: "inline-grid shrink-0 auto-cols-[minmax(auto,1fr)] grid-flow-col gap-[.09em]",
    cell: "relative isolate inline-grid select-none justify-items-center rounded-[.12em] px-[.16em] py-[.1em] leading-[1.25]",
    // Every letter the cell will show, holding it open.
    room: "invisible col-start-1 row-start-1 whitespace-pre",
    half: "absolute inset-x-0 h-[calc(50%-.5px)] overflow-hidden border border-border bg-surface",
    letter:
      "absolute inset-x-0 flex h-[calc(200%+3px)] items-center justify-center whitespace-pre before:content-[attr(data-g)]",
    // The shade a flap turns through as it leaves the light.
    shade: "absolute inset-0 bg-foreground opacity-0",
    pause: "inline-flex size-8 shrink-0 text-muted-foreground",
  },
  variants: {
    side: {
      top: { half: "top-0 origin-bottom rounded-t-[inherit] border-b-0", letter: "-top-px" },
      bottom: { half: "bottom-0 origin-top rounded-b-[inherit] border-t-0", letter: "-bottom-px" },
    },
    // The two flaps that turn lie over the two halves that stay, and show only while they turn.
    flap: { true: { half: "z-10 opacity-0 [backface-visibility:hidden]" } },
  },
});

export interface FlapBoardProps extends Omit<ComponentProps<"span">, "children"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "platform"
   */
  preset?: "platform" | "arrivals-hall" | "ticket-window";
  /** The words it shows in turn. Shorter ones leave their last cells blank. */
  words: readonly string[];
  /**
   * How long each word stays, in seconds.
   * @default 3
   */
  interval?: number;
  /**
   * How many letters each cell flips through to reach the next word.
   * @default 1
   */
  turns?: number;
}
