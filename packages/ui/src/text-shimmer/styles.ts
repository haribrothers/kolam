import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";

/** One pass of the sheen across the text, from its end edge to its start edge. */
export const textShimmerKeyframes =
  "@keyframes kolam-text-shimmer{from{background-position:100% 0}to{background-position:0 0}}";

export const textShimmerStyles = tv({
  base: [
    // The text is painted with a band of muted-foreground on foreground. Both colours keep 4.5:1
    // on the background and surface tokens, so the text stays readable all the way through.
    "bg-linear-to-r from-foreground from-40% via-muted-foreground via-50% to-foreground to-60%",
    "bg-size-[250%_100%] bg-clip-text text-transparent",
    "animate-[kolam-text-shimmer_var(--duration-loop)_linear_infinite]",
    "data-paused:[animation-play-state:paused]",
    // The still frame: plain foreground text.
    "data-still:animate-none data-still:bg-none data-still:text-foreground",
    "motion-reduce:animate-none motion-reduce:bg-none motion-reduce:text-foreground",
  ],
});

export interface TextShimmerProps extends ComponentProps<"span"> {
  /** The element it renders: a span by default, or a heading or paragraph. */
  as?: "span" | "p" | "h1" | "h2" | "h3" | "h4";
}
