import type { HTMLAttributes } from "react";
import { tv } from "tailwind-variants";

export const sliderStyles = tv({
  slots: {
    root: [
      "relative flex w-full touch-none select-none flex-col gap-2",
      "data-disabled:pointer-events-none data-disabled:opacity-(--opacity-disabled)",
    ],
    control: "relative flex h-5 w-full items-center",
    track: "relative h-1 w-full grow rounded-full bg-track",
    range: "absolute h-full rounded-full bg-primary",
    thumb: [
      "group/thumb block size-4.5 cursor-grab rounded-full border-[length:var(--slider-thumb-border-width,2px)] border-primary bg-surface outline-none",
      "transition-shadow duration-(--duration-fast) ease-standard active:cursor-grabbing",
      "focus-visible:shadow-focus-ring has-focus-visible:shadow-focus-ring",
    ],
    tooltip: [
      "pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap",
      "rounded-badge bg-primary px-1.5 py-0.5 font-medium text-primary-foreground text-xs tabular-nums",
      "transition-opacity duration-(--duration-fast) ease-standard",
    ],
    marks: "relative h-4 w-full text-muted-foreground text-xs tabular-nums",
    mark: "absolute top-0 -translate-x-1/2 rtl:translate-x-1/2",
  },
  variants: {
    showValue: {
      true: { tooltip: "opacity-100" },
      false: {
        tooltip:
          "opacity-0 group-focus-within/thumb:opacity-100 group-data-dragging/thumb:opacity-100",
      },
    },
  },
  defaultVariants: { showValue: false },
});

interface SliderSharedProps
  extends Omit<HTMLAttributes<HTMLElement>, "onChange" | "defaultValue" | "dir" | "color"> {
  min?: number;
  max?: number;
  step?: number;
  /** Labelled values under the track, such as [0, 25, 50, 75, 100]. */
  marks?: number[];
  /** Keeps the value tooltip above each thumb visible; otherwise it shows while a thumb is focused or dragged. */
  showValue?: boolean;
  /** Names each thumb of a range slider. Defaults to "Minimum" and "Maximum". */
  thumbLabels?: string[];
  disabled?: boolean;
  /** Submits the value with its form under this name. */
  name?: string;
  /** Formats the value in the tooltip and for assistive technology. */
  format?: Intl.NumberFormatOptions;
  /** The starting value of an uncontrolled slider: one number, or two for a range. */
  defaultValue?: number | number[];
}

export interface SliderProps extends SliderSharedProps {
  /** One number for a single thumb, or two for a range. */
  value?: number | number[];
  onValueChange?: (value: number | number[]) => void;
}

/** The Radix variant always takes and gives an array, one value per thumb. */
export interface RadixSliderProps extends SliderSharedProps {
  value?: number[];
  onValueChange?: (value: number[]) => void;
}

/** Page Up / Page Down and Shift + arrow move by a tenth of the range, never less than one step. */
export function largeStepOf(min: number, max: number, step: number): number {
  return Math.max(step, Math.round((max - min) / 10 / step) * step);
}

export function percentOf(value: number, min: number, max: number): number {
  return ((value - min) / (max - min)) * 100;
}

export function formatValue(value: number, format?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(undefined, format).format(value);
}
