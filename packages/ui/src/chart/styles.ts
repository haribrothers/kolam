import type { ReactNode } from "react";
import { tv } from "tailwind-variants";
import { focusRing } from "../../system/control";

export const chartStyles = tv({
  slots: {
    root: ["relative w-full min-w-0 rounded-badge", focusRing],
    plot: "h-full w-full [&_.recharts-surface]:outline-none [&_.recharts-wrapper]:outline-none",
    tooltip: [
      "pointer-events-none flex flex-col gap-0.5 rounded-badge border border-border bg-surface px-2.5 py-1.5",
      "text-foreground text-xs shadow-overlay",
    ],
    tooltipValue: "font-medium font-mono tabular-nums",
    table: "w-full",
    donut: "flex flex-wrap items-center gap-8",
    donutPlot: "relative size-44 shrink-0",
    donutCentre:
      "pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center",
    donutTotal: "h3 font-semibold text-foreground tabular-nums",
    donutCaption: "caption text-muted-foreground",
    legend: "flex min-w-48 flex-1 flex-col gap-1",
    legendRow: [
      "flex min-h-8 cursor-default items-center gap-2 rounded-badge px-1 text-foreground text-sm",
      "transition-opacity duration-(--duration-fast) ease-standard",
      "data-dimmed:opacity-(--opacity-placeholder-bar)",
      focusRing,
    ],
    legendDot: "size-2 shrink-0 rounded-full",
    legendValue: "ms-auto font-mono text-muted-foreground text-xs tabular-nums",
    withLegend: "flex flex-col gap-3",
    seriesLegend: "flex flex-wrap gap-x-4 gap-y-1 text-foreground text-xs",
    seriesLegendItem: "flex items-center gap-1.5",
    sparkline: "h-14 w-full",
  },
});

/** One series of a chart: the data key it reads and the name people see. */
export interface ChartSeries {
  key: string;
  label: string;
}

export interface ChartProps {
  /** `area` and `line` for trends, `bar` for counts per period. */
  type?: "area" | "line" | "bar";
  /** One record per point on the x-axis. */
  data: Record<string, string | number>[];
  /** The key of the x-axis value in each record, such as `month`. */
  index: string;
  /**
   * The series, in colour order: the first takes `--chart-1`, the second `--chart-2` and so on.
   * A series keeps its colour when another is hidden. With four or more shown, a legend under
   * the chart names each series with its latest value, so no colour has to stand alone.
   */
  series: ChartSeries[];
  /** Keys of series to leave out; the rest keep their colours. */
  hidden?: string[];
  /** The chart's name: the table view's caption and the start of its text alternative. */
  title: string;
  /**
   * What the chart shows, for screen readers, such as "Revenue by month, rising from 18 to 52
   * thousand dollars". Without it the text alternative names the highest and lowest values.
   */
  description?: string;
  /** Formats a value in full, for the tooltip, the table and the text alternative. */
  formatValue?: (value: number) => string;
  /** Formats a value on the y-axis, such as 52k. */
  formatAxis?: (value: number) => string;
  /** The x-axis label of a point, such as "Jan". */
  formatIndex?: (value: string | number) => string;
  /** Labels every x-axis point (`all`), every other one (`alternate`) or every nth one. */
  ticks?: "all" | "alternate" | number;
  /** The point marked by hover or keyboard, when you control it. */
  activeIndex?: number | null;
  /**
   * Called with the point the pointer or keyboard marks, and `null` when the mark goes. With it
   * the chart shows a crosshair instead of a tooltip, so a headline can show the value.
   */
  onActiveIndexChange?: (index: number | null) => void;
  /** How the marked point is announced, such as "August 2026, $38,200". */
  announce?: (index: number) => string;
  /** Marks the last point with a dot and a soft halo while nothing is hovered. */
  highlightLast?: boolean;
  /** For bars: bars from this index on are solid; the ones before it use the gradient fill. */
  solidFrom?: number;
  /** Shows the y-axis. */
  yAxis?: boolean;
  /** `table` replaces the chart with a table of the same data. */
  view?: "chart" | "table";
  className?: string;
}

export interface DonutChartDatum {
  name: string;
  value: number;
}

export interface DonutChartProps {
  /** One segment per category; from the sixth category on they fold into "Other". */
  data: DonutChartDatum[];
  /** The chart's name, shown above the legend: "Plan mix". */
  title: string;
  /** What the chart shows, for screen readers. Defaults to the categories and their shares. */
  description?: string;
  /** The number in the centre, such as "1,284". */
  total?: string;
  /** The word under the number, such as "customers". */
  totalLabel?: string;
  /** Formats a count for the tooltip and the table. */
  formatValue?: (value: number) => string;
  /** `table` replaces the chart with a table of the same data. */
  view?: "chart" | "table";
  className?: string;
}

export interface SparklineProps {
  /** The values, oldest first. */
  data: number[];
  /** The series colour, 1 to 5: `--chart-1` to `--chart-5`. */
  color?: 1 | 2 | 3 | 4 | 5;
  /** What the trend says, such as "Sign-ups trending up": the sparkline's accessible name. */
  label: string;
  className?: string;
}

export interface ChartTooltipProps {
  title: ReactNode;
  rows: { label: ReactNode; value: ReactNode; color?: string }[];
}
