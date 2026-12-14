import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";

export const barListStyles = tv({
  slots: {
    root: "flex w-full flex-col gap-3",
    item: "flex flex-col gap-1.5",
    row: "flex items-baseline justify-between gap-3 text-foreground text-sm",
    value: "font-mono text-muted-foreground text-xs tabular-nums",
    track: "h-2 w-full overflow-hidden rounded-full bg-muted",
    bar: "h-full rounded-full transition-[width] duration-(--duration-base) ease-standard motion-reduce:transition-none",
  },
});

export interface BarListItem {
  name: string;
  value: number;
}

export interface BarListProps extends Omit<ComponentProps<"ul">, "children"> {
  /** The rows, largest first. The largest fills the full width; the rest are drawn to scale. */
  data: BarListItem[];
  /** Formats a row's value, such as "48%". */
  formatValue?: (value: number) => string;
  /** Colours each row in turn from `--chart-1` (`series`), or every row `--chart-1` (`single`). */
  colors?: "series" | "single";
}
