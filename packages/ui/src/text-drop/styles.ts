import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";

export const textDropStyles = tv({
  slots: {
    root: "group/drop relative inline-flex max-w-full flex-col items-start gap-3",
    // The box the letters are thrown about in.
    box: "relative",
    text: "m-0",
    full: "sr-only select-none",
    word: "inline-block whitespace-nowrap",
    letter: "relative inline-block group-data-waiting/drop:opacity-0",
    controls: "flex flex-wrap gap-2 tracking-normal",
  },
  variants: {
    grab: {
      true: {
        root: "flex w-full",
        box: "flex min-h-40 w-full items-center",
        letter: "cursor-grab touch-none select-none data-held:z-10 data-held:cursor-grabbing",
      },
    },
    clicks: { true: { box: "cursor-pointer" } },
  },
});

/** The longest anything takes to come to rest, in seconds. */
export const textDropWithin = 1.2;

export interface TextDropProps extends Omit<ComponentProps<"div">, "children"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "ripe-mangoes"
   */
  preset?: "ripe-mangoes" | "rubber-balls" | "paper-weights" | "loose-type";
  /** The text whose letters fall. Screen readers get all of it at once. */
  text: string;
  /**
   * The element it renders: a span, or a heading or paragraph.
   * @default "span"
   */
  as?: "span" | "p" | "h1" | "h2" | "h3" | "h4";
  /**
   * Drops once when it comes into view or as the page loads, or on every click.
   * @default "in-view"
   */
  trigger?: "in-view" | "load" | "click";
  /**
   * How much of its speed a letter keeps each time it lands, from 0 to 0.8.
   * @default 0.35
   */
  bounce?: number;
  /**
   * Lets each letter be picked up and thrown about the box, by mouse or finger.
   * @default false
   */
  grab?: boolean;
  /**
   * With `grab`: how long after the last throw the letters fly home, in seconds. 0 leaves them.
   * @default 2
   */
  returnAfter?: number;
}

/** What the part that throws the letters about answers to. */
export interface TextDropBox {
  /** How much speed a letter keeps off an edge, and how long until they all go home. */
  settings: { bounce: number; returnAfter: number };
  /** Sends every letter home now. */
  putBack(): void;
  /** Runs only while it can be seen. */
  setActive(active: boolean): void;
  destroy(): void;
}
