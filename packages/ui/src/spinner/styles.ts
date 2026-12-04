import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";

/** One turn of the spinner. Added to the document once, however many spinners render. */
export const spinKeyframes = "@keyframes kolam-spin{to{transform:rotate(1turn)}}";

export const spinnerStyles = tv({
  slots: {
    root: "inline-flex items-center gap-2 align-middle text-muted-foreground",
    // A turn takes about a second; with reduced motion it keeps turning, three times slower, so
    // "working" still shows.
    icon: [
      "shrink-0 animate-[kolam-spin_calc(var(--duration-slower)*2)_linear_infinite]",
      "motion-reduce:animate-[kolam-spin_calc(var(--duration-slower)*6)_linear_infinite]",
    ],
    label: "text-sm",
  },
  variants: {
    size: {
      sm: { icon: "size-3.5" },
      md: { icon: "size-4.5" },
      lg: { icon: "size-6" },
    },
  },
  defaultVariants: { size: "md" },
});

export interface SpinnerProps extends Omit<ComponentProps<"span">, "children"> {
  /** sm 14 px, md 18 px, lg 24 px. */
  size?: "sm" | "md" | "lg";
  /** What is loading, for screen readers ("Loading members…"). Default "Loading". */
  label?: string;
  /** Show the label next to the spinner; otherwise it is visually hidden. */
  showLabel?: boolean;
  /** Milliseconds before the spinner appears, so fast loads never flash it. Default 300. */
  delay?: number;
}

/** How long a spinner waits before it appears. */
export const SPINNER_DELAY = 300;
