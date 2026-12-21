import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

export const dialStyles = tv({
  slots: {
    root: "inline-flex flex-col items-center gap-2 select-none",
    face: [
      "relative grid touch-none place-items-center rounded-full outline-none",
      "cursor-grab active:cursor-grabbing focus-visible:shadow-focus-ring",
      "pointer-coarse:min-h-touch-min pointer-coarse:min-w-touch-min",
      "data-disabled:pointer-events-none data-disabled:opacity-(--opacity-disabled)",
    ],
    art: "absolute inset-0 size-full overflow-visible",
    // Marks up to the value light up.
    tick: "stroke-border transition-[stroke] duration-(--duration-fast) data-on:stroke-muted-foreground [stroke-linecap:round] [stroke-width:1.5]",
    track: "fill-none stroke-border [stroke-linecap:round] [stroke-width:3]",
    trail: "fill-none stroke-(--k-trail) [stroke-linecap:round] [stroke-width:3]",
    // The knob: a raised disc with a line that points at the value.
    knob: "absolute inset-[22%] rounded-full border border-border bg-surface",
    pointer:
      "absolute top-[9%] left-1/2 h-[26%] w-[6%] min-w-0.5 -translate-x-1/2 rounded-full bg-foreground",
    readout: "font-medium text-foreground text-sm tabular-nums",
    name: "text-muted-foreground text-xs",
  },
  variants: {
    size: {
      sm: { face: "size-16" },
      md: { face: "size-24" },
      lg: { face: "size-32", readout: "text-base" },
    },
  },
  defaultVariants: { size: "md" },
});

export interface DialProps
  extends Omit<ComponentProps<"div">, "children" | "defaultValue" | "onChange" | "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "studio"
   */
  preset?: "studio" | "amp" | "fine";
  /**
   * The lowest value.
   * @default 0
   */
  min?: number;
  /**
   * The highest value.
   * @default 100
   */
  max?: number;
  /**
   * How far one step moves it.
   * @default 1
   */
  step?: number;
  /** The value, when you control it. */
  value?: number;
  /** The value at first, when the dial keeps its own. */
  defaultValue?: number;
  /** Called with each new value. */
  onValueChange?: (value: number) => void;
  /**
   * What it sets, its name for screen readers and under the readout.
   * @default "Volume"
   */
  label?: string;
  /**
   * Fills an arc in the accent behind the knob, from the lowest value to the knob.
   * @default false
   */
  trail?: boolean;
  /**
   * Text after the number in the readout, such as "%" or " dB".
   * @default ""
   */
  unit?: string;
  /**
   * The colour of the trail: a theme colour, or any CSS colour.
   * @default "accent"
   */
  color?: ColorToken | CssColor;
  /**
   * 64, 96 or 128 px across.
   * @default "md"
   */
  size?: "sm" | "md" | "lg";
  /**
   * Shows marks round the dial, lit up to the value.
   * @default true
   */
  ticks?: boolean;
  /** Can't be turned. */
  disabled?: boolean;
}
