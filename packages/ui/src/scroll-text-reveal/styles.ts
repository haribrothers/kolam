import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";

/**
 * Each word is one keyframe animation that the scroll position plays. Where the browser has scroll
 * timelines it runs without script, between two points of the paragraph's way through the page;
 * elsewhere it stays paused and --k-read, how far the reader is, says which moment of it to show.
 * Without script no word is dimmed: `data-live` goes on once the paragraph has been measured.
 */
export const scrollTextRevealCss = [
  "@keyframes kolam-read{from{color:var(--faint-foreground);translate:0 var(--k-lift)}}",
  "@keyframes kolam-read-blur{from{color:var(--faint-foreground);translate:0 var(--k-lift);filter:blur(var(--k-blur))}to{filter:blur(0)}}",
  "[data-slot=scroll-text-reveal]{view-timeline:--kolam-read block}",
  "[data-live] [data-read-word]{--k-span:calc(var(--k-to) - var(--k-from));animation:var(--k-name) var(--duration-loop) linear both;animation-timeline:--kolam-read;animation-range:cover calc(var(--k-from) + var(--k-span)*var(--k-a)) cover calc(var(--k-from) + var(--k-span)*var(--k-b))}",
  "[data-script] [data-read-word]{animation-timeline:auto;animation-play-state:paused;animation-delay:calc(-1*var(--duration-loop)*clamp(0,(var(--k-read) - var(--k-a))/(var(--k-b) - var(--k-a)),1))}",
  "@media print{[data-live] [data-read-word]{animation:none}}",
].join("\n");

export const scrollTextRevealStyles = tv({
  slots: {
    root: "relative text-foreground",
    full: "sr-only select-none",
    // A word never breaks across lines.
    word: "inline-block whitespace-nowrap",
  },
});

export interface ScrollTextRevealProps extends ComponentProps<"p"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "lamp-light"
   */
  preset?: "lamp-light" | "rising-tide" | "clearing-mist";
  /**
   * The element it renders.
   * @default "p"
   */
  as?: "p" | "div" | "span" | "h1" | "h2" | "h3" | "h4";
  /**
   * What each word does as the reader reaches it: only brightens, or lifts 6 px too.
   * @default "brighten"
   */
  effect?: "brighten" | "rise";
  /**
   * How blurred a word is before it brightens, in px.
   * @default 0
   */
  blur?: number;
  /**
   * How many words brighten at the same time.
   * @default 4
   */
  spread?: number;
}
