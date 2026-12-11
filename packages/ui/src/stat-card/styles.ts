import type { ComponentProps, ReactNode } from "react";
import { tv } from "tailwind-variants";

/**
 * Follows the layout style: in the flat style a surface with a 1 px border, radius-xl and no
 * shadow; in the inset style radius-3xl and no border on the tinted ground. The glow variant is a
 * dark surface with a soft `--chart-1` glow in its corner, in light and dark mode alike.
 */
export const statCardStyles = tv({
  slots: {
    root: [
      "relative isolate flex min-w-0 flex-col gap-3 overflow-hidden rounded-xl border border-border bg-surface p-5 text-foreground",
      "inset:rounded-3xl inset:border-0",
    ],
    header: "flex items-start justify-between gap-3",
    label: "text-muted-foreground text-sm",
    line: "flex flex-wrap items-baseline gap-x-3 gap-y-1",
    value: "font-semibold text-foreground tabular-nums tracking-tight",
    deltaPill: [
      "inline-flex h-5 items-center gap-1 rounded-full px-2 font-medium text-xs tabular-nums [&_svg]:size-3",
    ],
    deltaText: "font-medium text-xs tabular-nums",
    deltaLabel: "text-muted-foreground text-sm",
    chart: "min-w-0",
  },
  variants: {
    size: {
      lg: { value: "display" },
      md: { value: "h2" },
    },
    tone: {
      good: { deltaPill: "bg-success-subtle text-success-text", deltaText: "text-success-text" },
      bad: { deltaPill: "bg-danger-subtle text-danger-text", deltaText: "text-danger-text" },
      neutral: { deltaPill: "bg-muted text-muted-foreground", deltaText: "text-muted-foreground" },
    },
    variant: {
      default: {},
      glow: {
        root: [
          "border-0 bg-surface",
          "before:absolute before:-end-16 before:-top-16 before:-z-1 before:size-64 before:rounded-full",
          "before:bg-[radial-gradient(closest-side,color-mix(in_oklch,var(--chart-1)_45%,transparent),transparent)]",
        ],
      },
    },
  },
  defaultVariants: { size: "lg", tone: "neutral", variant: "default" },
});

export interface StatCardProps extends Omit<ComponentProps<"div">, "children"> {
  /** What the number counts, such as "Revenue". */
  label: string;
  /** The number. When it changes it ticks to the new value over 600 ms. */
  value: number;
  /** Formats the number for display, such as "$52,480". */
  format?: (value: number) => string;
  /** Shown in place of the number while set, such as a hovered month's value; it doesn't tick. */
  display?: string;
  /** The change as a signed number; its sign gives the arrow, and 0 a neutral pill. */
  delta?: number;
  /** How the change reads, such as "11.2%" or "+0.3 pts". */
  deltaText?: string;
  /** What the change compares with, such as "vs last year". */
  deltaLabel?: string;
  /** Whether a rise is good (`up`, the default) or bad (`down`, such as churn). */
  goodDirection?: "up" | "down";
  /** `pill` puts the change on a tinted pill with an arrow; `text` colours the text only. */
  deltaStyle?: "pill" | "text";
  /** `lg` uses the display text style; `md` the h2 style, for rows of small cards. */
  size?: "lg" | "md";
  /** `glow` is a dark card with a soft glow, for one highlighted number. */
  variant?: "default" | "glow";
  /** A control in the top corner, such as a "⋯" menu. */
  action?: ReactNode;
  /** The chart under the number. */
  children?: ReactNode;
}
