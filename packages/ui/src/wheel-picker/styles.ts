import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";

export const wheelPickerStyles = tv({
  slots: {
    root: [
      "group/wheel relative isolate inline-flex min-w-24 touch-none select-none overflow-hidden rounded-control outline-none",
      "[--k-row:2.25rem] pointer-coarse:[--k-row:var(--touch-min)]",
      "cursor-grab active:cursor-grabbing",
      "focus-visible:shadow-focus-ring",
      "data-disabled:pointer-events-none data-disabled:opacity-(--opacity-disabled)",
    ],
    // The middle row, where the chosen option rests.
    band: "pointer-events-none absolute inset-x-1 top-1/2 -z-10 h-(--k-row) -translate-y-1/2 rounded-control",
    // The rows fade out where the wheel turns away; a mask reads only how opaque its colour is.
    drum: "absolute inset-0 [perspective:var(--perspective)] [transform-style:preserve-3d] [mask-image:linear-gradient(transparent,var(--foreground)_32%,var(--foreground)_68%,transparent)]",
    option: [
      "absolute inset-x-0 top-1/2 -mt-[calc(var(--k-row)/2)] flex h-(--k-row) items-center justify-center px-3 text-base text-muted-foreground tabular-nums [backface-visibility:hidden] before:content-[attr(data-label)]",
      "data-selected:font-medium data-selected:text-foreground",
    ],
  },
  variants: {
    highlight: {
      band: { band: "bg-muted" },
      lines: {
        band: "rounded-none border-border border-y bg-transparent",
      },
      accent: { band: "bg-accent-subtle", option: "data-selected:text-accent-text" },
    },
  },
  defaultVariants: { highlight: "band" },
});

/** An option: its value, and the words shown when they differ from the value. */
export type WheelPickerOption = string | { value: string; label: string };

export interface WheelPickerProps
  extends Omit<ComponentProps<"div">, "children" | "defaultValue" | "onChange"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "booking"
   */
  preset?: "booking" | "compact" | "long-reel";
  /** The options in order, top to bottom. */
  options: readonly WheelPickerOption[];
  /** The chosen value, when you control it. */
  value?: string;
  /** The value chosen at first, when the wheel keeps its own. */
  defaultValue?: string;
  /** Called with the value the wheel settles on. */
  onValueChange?: (value: string) => void;
  /**
   * The wheel's name for screen readers, such as "Hour".
   * @default "Choose"
   */
  label?: string;
  /**
   * How many rows show, 3 to 9 (odd numbers keep the chosen one in the middle).
   * @default 5
   */
  visible?: number;
  /**
   * Turns on round from the last option to the first.
   * @default false
   */
  loop?: boolean;
  /**
   * How the chosen row is marked: a soft band, two lines, or the accent.
   * @default "band"
   */
  highlight?: "band" | "lines" | "accent";
  /** Can't be turned. */
  disabled?: boolean;
}
