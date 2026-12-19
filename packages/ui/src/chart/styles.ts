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
    tooltipValue: "font-medium font-mono tabular-nums whitespace-nowrap",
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
    legendAmount: "ms-auto font-medium text-foreground tabular-nums",
    legendValue: "ms-auto font-mono text-muted-foreground text-xs tabular-nums",
    withLegend: "flex flex-col gap-3",
    seriesLegend: "flex flex-wrap gap-x-4 gap-y-1 text-foreground text-xs",
    seriesLegendItem: "flex items-center gap-1.5",
    // A legend of names only, centred under the chart.
    namesLegend: "flex flex-wrap justify-center gap-x-4 gap-y-1 text-muted-foreground text-xs",
    sparkline: "h-14 w-full",
    valueLabel: "fill-foreground font-medium text-xs tabular-nums",
    polar: "flex w-full min-w-0 flex-col gap-3",
    polarPlot: "relative mx-auto w-full",
    polarTooltip: "pointer-events-none absolute end-0 top-0 z-10",
    polarTick: "fill-muted-foreground text-xs",
    radialRow: "flex flex-wrap items-center justify-center gap-6",
  },
  variants: {
    size: {
      sm: { donutPlot: "size-44" },
      md: { donutPlot: "size-52" },
      lg: { donutPlot: "size-60" },
    },
  },
});

/** One series of a chart: the data key it reads and the name people see. */
export interface ChartSeries {
  key: string;
  label: string;
  /**
   * The series colour slot, 1 to 5, when it shouldn't follow the series order: a one-series
   * chart can take `--chart-2` so a page of charts isn't all one colour.
   */
  color?: 1 | 2 | 3 | 4 | 5;
  /**
   * For lines and areas: a dashed line with no fill, for what the other series compare with, such
   * as the period before. It is `--chart-other` unless it has a colour slot.
   */
  dashed?: boolean;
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
  /**
   * Labels every x-axis point (`all`), every other one (`alternate`), every nth one, or the points
   * at the positions listed, such as `[0, 15, 29]`.
   */
  ticks?: "all" | "alternate" | number | number[];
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
  /** Areas and bars stack on each other, adding up to the total. */
  stacked?: boolean;
  /** `step` holds each value until the next point; lines and areas only. */
  curve?: "monotone" | "step";
  /** For bars: `horizontal` lays the bars along the x-axis with the categories down the side. */
  orientation?: "vertical" | "horizontal";
  /** Writes each value on its bar, or above its point. */
  valueLabels?: boolean;
  /** For lines and areas: marks every point with a 3 px dot. */
  dots?: boolean;
  /** For bars: the colour slot of bars below zero, so a loss reads apart from a gain. */
  negativeColor?: 1 | 2 | 3 | 4 | 5;
  /** For bars: the space between categories, in pixels or as a share such as `"24%"`. */
  barCategoryGap?: number | string;
  /**
   * Names each series under the chart. From four series on the legend always shows, with each
   * series' latest value.
   */
  legend?: boolean;
  /** The y-axis range, such as `[0, 60]`. Defaults to zero up to the highest value. */
  domain?: [number, number];
  /** The y-axis values to label, such as `[0, 20, 40, 60]`. */
  yTicks?: number[];
  /** The tooltip's heading for a point, such as "2 June 2026". Defaults to `formatIndex`. */
  formatTooltipIndex?: (value: string | number) => string;
  /** A line of context under the tooltip's values for a point, such as an incident. */
  tooltipNote?: (index: number) => string | undefined;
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
  /** What the values are, for the tooltip and the table, such as "Revenue". Defaults to "Count". */
  valueLabel?: string;
  /** Writes each category's value before its share in the side legend. */
  legendValues?: boolean;
  /** `pie` fills the circle with no hole in the middle. */
  variant?: "donut" | "pie";
  /**
   * Where the categories are named: `side` lists each with its share beside the chart, `bottom`
   * names them in a row under it, `none` leaves them to labels, the tooltip and the table.
   */
  legend?: "side" | "bottom" | "none";
  /** Shows the title above the side legend. Turn it off when a card heading already names it. */
  showTitle?: boolean;
  /** Writes each category's name and share beside its segment. */
  labels?: boolean;
  /**
   * Lifts the hovered or focused segment out of the ring and shows its share in the centre in
   * place of the total.
   */
  lift?: boolean;
  /** The category marked while nothing is hovered or focused, such as "Pro". */
  defaultActive?: string;
  /** sm 176 · md 208 · lg 240 px. */
  size?: "sm" | "md" | "lg";
  /** `table` replaces the chart with a table of the same data. */
  view?: "chart" | "table";
  className?: string;
}

export interface RadarChartProps {
  /** One record per measure around the chart, such as `{ area: "API", pro: 30, business: 72 }`. */
  data: Record<string, string | number>[];
  /** The key of the measure's name in each record, such as `area`. */
  index: string;
  /** The shapes drawn on the grid, in colour order from `--chart-1`. */
  series: ChartSeries[];
  /** The chart's name: the table view's caption and the start of its text alternative. */
  title: string;
  /** What the chart shows, for screen readers. Defaults to the highest and lowest measures. */
  description?: string;
  /** Formats a value for the tooltip, the table and the text alternative. */
  formatValue?: (value: number) => string;
  /** The grid behind the shapes. `dots` draws a dotted grid and marks every value with a dot. */
  gridType?: "polygon" | "circle" | "dots" | "none";
  /** Marks every value with a 3 px dot, on any grid. */
  dots?: boolean;
  /** The value at the outer edge. Defaults to the highest value. */
  max?: number;
  /** Names each series under the chart. Defaults to on for two or more series. */
  legend?: boolean;
  /** `table` replaces the chart with a table of the same data. */
  view?: "chart" | "table";
  className?: string;
}

export interface RadialChartDatum {
  name: string;
  value: number;
  /** The value that fills the ring. Defaults to the chart's `max`. */
  max?: number;
}

export interface RadialChartProps {
  /**
   * One value and its max for a progress ring; several for one ring each, outermost first; or,
   * with `variant="half"`, the parts that stack along a half ring.
   */
  data: RadialChartDatum[];
  /** `half` stacks the parts along a half ring with the total in the centre. */
  variant?: "full" | "half";
  /** The value that fills a ring, for data without its own `max`. */
  max?: number;
  /** The chart's name: the table view's caption and the start of its text alternative. */
  title: string;
  /** What the chart shows, for screen readers. Defaults to each ring and its share. */
  description?: string;
  /** Formats a value for the tooltip and the table. */
  formatValue?: (value: number) => string;
  /** The big text in the centre. Defaults to a single ring's share, or a half ring's total. */
  total?: string;
  /** The words under it, such as "180 of 250 seats". */
  totalLabel?: string;
  /**
   * Names each ring or part with its share: `side` beside the chart, `bottom` under it. Defaults
   * to `side` for several rings, `bottom` for a half ring and `none` for a single ring.
   */
  legend?: "side" | "bottom" | "none";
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
  /** A line of context under the values. */
  note?: ReactNode;
}
