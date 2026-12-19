"use client";

import {
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Line,
  LineChart,
  Pie,
  PieChart,
  type PieLabelRenderProps,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadialBar,
  RadialBarChart,
  RadarChart as RechartsRadarChart,
  ReferenceDot,
  ReferenceLine,
  Sector,
  Tooltip,
  usePlotArea,
  useXAxisScale,
  XAxis,
  YAxis,
  ZIndexLayer,
} from "recharts";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../table";
import {
  type ChartProps,
  type ChartTooltipProps,
  chartStyles,
  type DonutChartDatum,
  type DonutChartProps,
  type RadarChartProps,
  type RadialChartProps,
  type SparklineProps,
} from "./styles";

const styles = chartStyles();

/** The colour of series slot `n` (1 to 5); anything past the fifth is "Other". */
export const chartColor = (slot: number) =>
  slot >= 1 && slot <= 5 ? `var(--chart-${slot})` : "var(--chart-other)";

const plain = (value: number) => value.toLocaleString();

/** The keys that move the mark on a chart that has focus. */
const markKeys = ["ArrowLeft", "ArrowRight", "Home", "End"];

/** The next marked point for a key press: Left and Right move by one, Home and End jump. */
export function nextIndex(key: string, current: number | null, count: number): number | null {
  if (count === 0) return null;
  const at = current ?? count - 1;
  if (key === "ArrowLeft") return Math.max(0, at - 1);
  if (key === "ArrowRight") return Math.min(count - 1, at + 1);
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return current;
}

/**
 * The text alternative of a chart with no description: its title, then the highest and lowest
 * values with where they fall, such as "Revenue, highest $52,480 in December, lowest $18,200 in
 * January".
 */
export function describeChart(
  title: string,
  points: { label: string; value: number }[],
  format: (value: number) => string = plain,
): string {
  if (points.length === 0) return title;
  let high = points[0] as { label: string; value: number };
  let low = high;
  for (const point of points) {
    if (point.value > high.value) high = point;
    if (point.value < low.value) low = point;
  }
  return `${title}, highest ${format(high.value)} in ${high.label}, lowest ${format(low.value)} in ${low.label}`;
}

/** Folds categories from the sixth on into one "Other", so a donut never needs a sixth colour. */
export function foldOther(data: DonutChartDatum[]): DonutChartDatum[] {
  if (data.length < 6) return data;
  const other = data.slice(5).reduce((sum, datum) => sum + datum.value, 0);
  return [...data.slice(0, 5), { name: "Other", value: other }];
}

/** A whole-number share, such as "31%". */
const percent = (share: number) => `${Math.round(share)}%`;

/** A chart without a description warns in development, so the gap is noticed before release. */
function useDescriptionWarning(description: string | undefined) {
  useEffect(() => {
    if (description === undefined && process.env.NODE_ENV !== "production") {
      console.warn("Chart needs a description for screen readers.");
    }
  }, [description]);
}

/** A duration token in milliseconds, such as `--duration-slow`, read where the chart sits. */
function readDuration(element: HTMLElement | null, token: string, fallback: number): number {
  if (!element) return fallback;
  const raw = getComputedStyle(element).getPropertyValue(token).trim();
  const value = Number.parseFloat(raw);
  if (Number.isNaN(value)) return fallback;
  return raw.endsWith("ms") ? value : value * 1000;
}

/** Whether reduced motion is on: the system setting, or `data-reduced-motion` on an ancestor. */
function prefersReducedMotion(element: HTMLElement | null): boolean {
  const forced = element?.closest("[data-reduced-motion]")?.getAttribute("data-reduced-motion");
  if (forced === "always") return true;
  if (forced === "never") return false;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

/**
 * Whether `--chart-fill-style` is `solid`: flat tints in place of gradients. It is read on every
 * draw, and again whenever the root element or the closest `[data-chart-fill-style]` element
 * changes its style, class or theme, so a switch that sets the token restyles charts at once.
 */
const readSolid = (node: HTMLElement) =>
  getComputedStyle(node).getPropertyValue("--chart-fill-style").trim() === "solid";

function useSolidFill(element: RefObject<HTMLElement | null>): boolean {
  const [solid, setSolid] = useState(false);
  useEffect(() => {
    const node = element.current;
    if (node) setSolid(readSolid(node));
  });
  useEffect(() => {
    const node = element.current;
    if (!node || typeof MutationObserver === "undefined") return;
    const observer = new MutationObserver(() => setSolid(readSolid(node)));
    const watched = ["style", "class", "data-theme", "data-mode", "data-chart-fill-style"];
    observer.observe(document.documentElement, { attributes: true, attributeFilter: watched });
    const scope = node.closest("[data-chart-fill-style]");
    if (scope) observer.observe(scope, { attributes: true, attributeFilter: watched });
    return () => observer.disconnect();
  }, [element]);
  return solid;
}

/**
 * When the chart first scrolls into view, and how its marks move: drawn in over --duration-slow
 * the first time, morphing over --duration-base when the data changes, and not at all with
 * reduced motion.
 */
function useChartMotion(element: RefObject<HTMLElement | null>) {
  const [seen, setSeen] = useState(false);
  const [motion, setMotion] = useState({ animate: false, slow: 320, base: 200 });
  const drawn = useRef(false);
  useEffect(() => {
    const node = element.current;
    if (!node) return;
    setMotion({
      animate: !prefersReducedMotion(node),
      slow: readDuration(node, "--duration-slow", 320),
      base: readDuration(node, "--duration-base", 200),
    });
    // With reduced motion there is no draw-in to wait for: the chart shows drawn at once.
    if (typeof IntersectionObserver === "undefined" || prefersReducedMotion(node)) {
      setSeen(true);
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setSeen(true);
        observer.disconnect();
      }
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [element]);
  // A setting that turns reduced motion on or off for the page applies to charts already on it.
  useEffect(() => {
    if (typeof MutationObserver === "undefined") return;
    const observer = new MutationObserver(() =>
      setMotion((was) => ({ ...was, animate: !prefersReducedMotion(element.current) })),
    );
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-reduced-motion"],
    });
    return () => observer.disconnect();
  }, [element]);
  useEffect(() => {
    if (!seen) return;
    const timer = setTimeout(() => {
      drawn.current = true;
    }, motion.slow);
    return () => clearTimeout(timer);
  }, [seen, motion.slow]);
  return {
    seen,
    animate: motion.animate,
    duration: drawn.current ? motion.base : motion.slow,
  };
}

/** The floating label for a bar, a point or a donut segment. */
export function ChartTooltip({ title, rows, note }: ChartTooltipProps) {
  return (
    <div data-slot="chart-tooltip" className={styles.tooltip()}>
      <span className="text-muted-foreground">{title}</span>
      {rows.map((row, i) => (
        <span key={i} className="flex items-center gap-2">
          {row.color ? (
            <span
              aria-hidden="true"
              className={styles.legendDot()}
              style={{ background: row.color }}
            />
          ) : null}
          <span>{row.label}</span>
          <span className={styles.tooltipValue()}>{row.value}</span>
        </span>
      ))}
      {note ? <span className="text-muted-foreground">{note}</span> : null}
    </div>
  );
}

/** Over every layer recharts draws in, whose highest, for labels, is 2000. */
const aboveMarks = 3000;

/** A tooltip beside a point of the x-axis, on the side with more room: for a point with no pointer on it. */
function TooltipAt({ at, children }: { at: string | number; children: ReactNode }) {
  const plot = usePlotArea();
  const x = useXAxisScale()?.(at, { position: "middle" });
  if (!plot || x === undefined) return null;
  const before = x > plot.x + plot.width / 2;
  return (
    <foreignObject
      x={before ? plot.x : x + 10}
      y={plot.y}
      width={Math.max(0, before ? x - 10 - plot.x : plot.x + plot.width - x - 10)}
      height={plot.height}
      className="pointer-events-none overflow-visible"
    >
      <div dir="ltr" className={before ? "flex justify-end" : "flex"}>
        {children}
      </div>
    </foreignObject>
  );
}

/** The chart's data as a table, named by the chart's title, with the numbers right-aligned. */
export function ChartTable({
  title,
  columns,
  rows,
}: {
  title: string;
  columns: string[];
  rows: (string | number)[][];
}) {
  return (
    <Table density="compact" className={styles.table()}>
      <TableCaption>{title}</TableCaption>
      <TableHeader>
        <TableRow>
          {columns.map((column, i) => (
            <TableHead key={column} numeric={i > 0}>
              {column}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={String(row[0])}>
            {row.map((cell, i) => (
              <TableCell key={i} numeric={i > 0}>
                {cell}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/** Series names in a row under a chart, each with its colour dot. */
function NamesLegend({
  label,
  items,
}: {
  label: string;
  items: { key: string; label: ReactNode; color: string }[];
}) {
  return (
    <ul data-slot="chart-legend" aria-label={label} className={styles.namesLegend()}>
      {items.map((item) => (
        <li key={item.key} className={styles.seriesLegendItem()}>
          <span
            aria-hidden="true"
            className={styles.legendDot()}
            style={{ background: item.color }}
          />
          <span>{item.label}</span>
        </li>
      ))}
    </ul>
  );
}

/** The tick values to label: every point, every nth one from the first, or the ones listed. */
function tickValues(data: ChartProps["data"], index: string, ticks: ChartProps["ticks"]) {
  const values = data.map((datum) => datum[index] as string | number);
  if (Array.isArray(ticks)) return values.filter((_, i) => ticks.includes(i));
  const step = ticks === "alternate" ? 2 : typeof ticks === "number" ? Math.max(1, ticks) : 1;
  return values.filter((_, i) => i % step === 0);
}

/** The dashes of a series that others compare with. */
const dash = "4 4";

const axisTick = { fill: "var(--muted-foreground)", fontSize: 12 };

/** About how wide a column of 12 px labels must be to fit the longest one. */
const labelWidth = (labels: string[], least: number) =>
  Math.max(least, 10 + 7 * Math.max(0, ...labels.map((label) => label.length)));

/**
 * A "number first" chart on Recharts with Kolam's defaults: 2 px monotone lines, bars with 4 px
 * rounded tops and a 2 px gap, a dashed horizontal grid, quiet axes with no lines, and series
 * colours from `--chart-1` on. Areas and bars can stack, lines and areas can step, bars can lie
 * horizontally, dip below zero and carry their values. It is an image named by `description`
 * that takes focus: Left and Right move a mark point by point, Home and End jump to the ends, and
 * a polite live region reads the marked point.
 */
export function Chart({
  type = "area",
  data,
  index,
  series,
  hidden = [],
  title,
  description,
  formatValue = plain,
  formatAxis,
  formatIndex = (value) => String(value),
  ticks = "all",
  activeIndex,
  onActiveIndexChange,
  announce,
  highlightLast = false,
  solidFrom,
  yAxis = true,
  stacked = false,
  curve = "monotone",
  orientation = "vertical",
  valueLabels = false,
  dots = false,
  negativeColor,
  barCategoryGap = 2,
  legend: namesLegend = false,
  domain,
  yTicks,
  formatTooltipIndex,
  tooltipNote,
  view = "chart",
  className,
}: ChartProps) {
  useDescriptionWarning(description);
  const id = useId().replace(/:/g, "");
  const root = useRef<HTMLDivElement>(null);
  const solid = useSolidFill(root);
  const { seen, animate, duration } = useChartMotion(root);
  const [ownActive, setOwnActive] = useState<number | null>(null);
  const active = activeIndex === undefined ? ownActive : activeIndex;
  const [spoken, setSpoken] = useState("");
  // The pointer's tooltip follows the pointer; a point marked by the keyboard shows its own.
  const [byKeyboard, setByKeyboard] = useState(false);
  const headline = onActiveIndexChange !== undefined;
  const setActive = (next: number | null) => {
    setOwnActive(next);
    onActiveIndexChange?.(next);
  };
  const shown = series
    .map((s, i) => ({
      ...s,
      color: s.dashed && !s.color ? chartColor(0) : chartColor(s.color ?? i + 1),
      gradient: `${id}-fill-${i + 1}`,
    }))
    .filter((s) => !hidden.includes(s.key));
  const first = shown[0];
  const label =
    description ??
    describeChart(
      title,
      first
        ? data.map((datum) => ({
            label: formatIndex(datum[index] as string | number),
            value: Number(datum[first.key]),
          }))
        : [],
      formatValue,
    );

  if (view === "table") {
    return (
      <ChartTable
        title={title}
        columns={[formatIndexHeading(index), ...shown.map((s) => s.label)]}
        rows={data.map((datum) => [
          formatIndex(datum[index] as string | number),
          ...shown.map((s) => formatValue(Number(datum[s.key]))),
        ])}
      />
    );
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const next = nextIndex(event.key, active, data.length);
    if (next === active || !markKeys.includes(event.key)) return;
    event.preventDefault();
    setActive(next);
    setByKeyboard(true);
    if (next !== null) setSpoken(announce ? announce(next) : defaultAnnouncement(next));
  };
  const defaultAnnouncement = (i: number) => {
    const datum = data[i];
    if (!datum) return "";
    return [
      formatIndex(datum[index] as string | number),
      ...shown.map((s) => formatValue(Number(datum[s.key]))),
    ].join(", ");
  };

  const horizontal = type === "bar" && orientation === "horizontal";
  const negative = shown.some((s) => data.some((datum) => Number(datum[s.key]) < 0));
  const curveType = curve === "step" ? "step" : "monotone";
  const markIndex = active ?? (highlightLast ? data.length - 1 : null);
  const markDatum = markIndex === null ? undefined : data[markIndex];
  /** Where a series' mark sits: its value, on top of the series under it when stacked. */
  const markY = (key: string, datum: Record<string, string | number>) => {
    if (!stacked) return Number(datum[key]);
    let sum = 0;
    for (const s of shown) {
      sum += Number(datum[s.key]);
      if (s.key === key) break;
    }
    return sum;
  };
  const common = {
    data,
    responsive: true,
    width: "100%" as const,
    height: "100%" as const,
    accessibilityLayer: false,
    margin: {
      top: valueLabels && !horizontal ? 24 : 12,
      right: horizontal && valueLabels ? 40 : 12,
      bottom: 0,
      left: yAxis || horizontal ? 0 : 12,
    },
    onMouseMove: (state: { activeTooltipIndex?: unknown }) => {
      setByKeyboard(false);
      const next = Number(state.activeTooltipIndex);
      if (!Number.isNaN(next) && state.activeTooltipIndex !== undefined && next !== active) {
        setActive(next);
      }
    },
    onMouseLeave: () => setActive(null),
  };
  const formatTick = formatAxis ?? formatValue;
  const tooltipFor = (at: string | number) =>
    headline || markDatum === undefined ? null : (
      <ChartTooltip
        title={(formatTooltipIndex ?? formatIndex)(at)}
        rows={shown.map((s) => ({
          label: s.label,
          value: formatValue(Number(markDatum[s.key])),
          color: s.color,
        }))}
        note={markIndex === null ? undefined : tooltipNote?.(markIndex)}
      />
    );
  const keyed = byKeyboard && active !== null ? markDatum?.[index] : undefined;
  const tooltip = (
    <Tooltip
      isAnimationActive={false}
      cursor={false}
      content={({ active: on, label: at }) =>
        on && keyed === undefined ? tooltipFor(at as string | number) : null
      }
    />
  );
  // Drawn last, over the marks.
  const keyedTooltip =
    keyed !== undefined && !horizontal && !headline ? (
      <ZIndexLayer zIndex={aboveMarks}>
        <TooltipAt at={keyed}>{tooltipFor(keyed)}</TooltipAt>
      </ZIndexLayer>
    ) : null;
  const axes = horizontal ? (
    <>
      <XAxis type="number" hide domain={domain} />
      <YAxis
        type="category"
        dataKey={index}
        tickFormatter={formatIndex}
        axisLine={false}
        tickLine={false}
        tick={axisTick}
        tickMargin={8}
        interval={0}
        width={labelWidth(
          data.map((datum) => formatIndex(datum[index] as string | number)),
          48,
        )}
      />
      {tooltip}
    </>
  ) : (
    <>
      <CartesianGrid vertical={false} strokeDasharray="4 4" stroke="var(--border)" />
      <XAxis
        dataKey={index}
        ticks={tickValues(data, index, ticks)}
        tickFormatter={formatIndex}
        axisLine={false}
        tickLine={false}
        tick={axisTick}
        tickMargin={8}
        interval={0}
        padding={type === "bar" ? undefined : { left: 8, right: 8 }}
      />
      <YAxis
        hide={!yAxis}
        tickFormatter={formatTick}
        axisLine={false}
        tickLine={false}
        tick={axisTick}
        width={yTicks ? labelWidth(yTicks.map(formatTick), 44) : 44}
        {...(domain ? { domain } : {})}
        {...(yTicks ? { ticks: yTicks, interval: 0 as const } : { tickCount: 4 })}
      />
      {negative ? <ReferenceLine y={0} stroke="var(--border)" /> : null}
      {tooltip}
    </>
  );
  const gradients = (
    <defs>
      {shown.map((s) =>
        type === "bar" ? (
          horizontal ? (
            <linearGradient key={s.key} id={s.gradient} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={s.color} stopOpacity={0.15} />
              <stop offset="100%" stopColor={s.color} stopOpacity={1} />
            </linearGradient>
          ) : (
            <linearGradient key={s.key} id={s.gradient} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.color} stopOpacity={1} />
              <stop offset="100%" stopColor={s.color} stopOpacity={0.15} />
            </linearGradient>
          )
        ) : (
          <linearGradient key={s.key} id={s.gradient} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={s.color} stopOpacity={0.28} />
            <stop offset="100%" stopColor={s.color} stopOpacity={0} />
          </linearGradient>
        ),
      )}
    </defs>
  );
  const crosshair =
    markDatum !== undefined && type !== "bar" ? (
      <>
        {active !== null ? (
          <ReferenceLine x={markDatum[index]} stroke="var(--border)" strokeWidth={1} />
        ) : null}
        {shown.map((s) => (
          <ReferenceDot
            key={`halo-${s.key}`}
            x={markDatum[index]}
            y={markY(s.key, markDatum)}
            r={active === null ? 8 : 6}
            fill={s.color}
            fillOpacity={0.18}
            stroke="none"
          />
        ))}
        {shown.map((s) => (
          <ReferenceDot
            key={`dot-${s.key}`}
            x={markDatum[index]}
            y={markY(s.key, markDatum)}
            r={4}
            fill={s.color}
            stroke="var(--surface)"
            strokeWidth={2}
          />
        ))}
      </>
    ) : null;
  const motion = { isAnimationActive: animate, animationDuration: duration, animationBegin: 0 };
  const pointDot = (color: string) =>
    dots ? { r: 3, fill: "var(--surface)", stroke: color, strokeWidth: 2 } : false;
  const labels = (key: string, position: "top" | "right") =>
    valueLabels ? (
      <LabelList
        dataKey={key}
        position={position}
        offset={8}
        className={styles.valueLabel()}
        formatter={(value) => formatValue(Number(value))}
      />
    ) : null;

  let plot: ReactNode = null;
  if (seen && type === "bar") {
    // Gradients fade towards the baseline, so stacks and bars below zero stay solid.
    const fades = !stacked && !negative;
    plot = (
      <BarChart
        {...common}
        layout={horizontal ? "vertical" : "horizontal"}
        barCategoryGap={barCategoryGap}
        barGap={2}
        stackOffset={negative && stacked ? "sign" : undefined}
      >
        {gradients}
        {axes}
        {shown.map((s, i) => {
          const top = !stacked || i === shown.length - 1;
          const radius: [number, number, number, number] = !top
            ? [0, 0, 0, 0]
            : horizontal
              ? [0, 4, 4, 0]
              : [4, 4, 0, 0];
          return (
            <Bar
              key={s.key}
              dataKey={s.key}
              name={s.label}
              radius={radius}
              stackId={stacked ? "stack" : undefined}
              {...motion}
            >
              {data.map((datum, j) => {
                const below = Number(datum[s.key]) < 0;
                const full = solid || !fades || (solidFrom !== undefined && j >= solidFrom);
                const dimmed = active !== null && active !== j;
                const fill =
                  below && negativeColor !== undefined
                    ? chartColor(negativeColor)
                    : full
                      ? s.color
                      : `url(#${s.gradient})`;
                return (
                  <Cell
                    key={j}
                    fill={fill}
                    className={dimmed ? "opacity-(--opacity-placeholder-bar)" : undefined}
                  />
                );
              })}
              {labels(s.key, horizontal ? "right" : "top")}
            </Bar>
          );
        })}
        {keyedTooltip}
      </BarChart>
    );
  } else if (seen && type === "line") {
    plot = (
      <LineChart {...common}>
        {axes}
        {shown.map((s) => (
          <Line
            key={s.key}
            type={curveType}
            dataKey={s.key}
            name={s.label}
            stroke={s.color}
            strokeWidth={2}
            strokeDasharray={s.dashed ? dash : undefined}
            dot={pointDot(s.color)}
            activeDot={false}
            {...motion}
          >
            {labels(s.key, "top")}
          </Line>
        ))}
        {crosshair}
        {keyedTooltip}
      </LineChart>
    );
  } else if (seen) {
    plot = (
      <AreaChart {...common}>
        {gradients}
        {axes}
        {shown.map((s) => (
          <Area
            key={s.key}
            type={curveType}
            dataKey={s.key}
            name={s.label}
            stackId={stacked ? "stack" : undefined}
            stroke={s.color}
            strokeWidth={2}
            strokeDasharray={s.dashed ? dash : undefined}
            fill={s.dashed ? "none" : solid ? s.color : `url(#${s.gradient})`}
            fillOpacity={solid ? 0.2 : 1}
            dot={pointDot(s.color)}
            activeDot={false}
            {...motion}
          >
            {labels(s.key, "top")}
          </Area>
        ))}
        {crosshair}
        {keyedTooltip}
      </AreaChart>
    );
  }

  // From the fourth series on, colours alone can't be told apart (--chart-4 is 2.1:1 on white),
  // so each series is named in a legend with its latest value.
  const legend = shown.length >= legendFrom;
  const names = !legend && namesLegend;
  const latest = data[data.length - 1];

  return (
    <div className={legend || names ? styles.withLegend({ class: className }) : className}>
      <div
        ref={root}
        role="img"
        aria-label={label}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the chart is explored with the arrow keys
        tabIndex={0}
        data-slot="chart"
        onKeyDown={onKeyDown}
        onBlur={() => {
          if (activeIndex === undefined || active !== null) setActive(null);
        }}
        className={styles.root({ class: legend || names ? "min-h-0 flex-1" : "h-full" })}
      >
        <div className={styles.plot()}>{plot}</div>
      </div>
      {legend ? (
        <ul
          data-slot="chart-legend"
          aria-label={`${title}, latest values`}
          className={styles.seriesLegend()}
        >
          {shown.map((s) => (
            <li key={s.key} className={styles.seriesLegendItem()}>
              <span
                aria-hidden="true"
                className={styles.legendDot()}
                style={{ background: s.color }}
              />
              <span>{s.label}</span>
              <span className={styles.tooltipValue()}>
                {latest === undefined ? "–" : formatValue(Number(latest[s.key]))}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      {names ? <NamesLegend label={`${title}, series`} items={shown} /> : null}
      <p aria-live="polite" className="sr-only">
        {spoken}
      </p>
    </div>
  );
}

/** Charts with this many series or more name each one in a legend with its latest value. */
export const legendFrom = 4;

const formatIndexHeading = (index: string) => index.charAt(0).toUpperCase() + index.slice(1);

/**
 * A donut with a legend: segments with small gaps and round ends in `--chart-1` on, the total in
 * the centre, and a legend with each share right-aligned. `variant="pie"` fills the circle;
 * `labels` names each segment beside it; `lift` lifts the marked segment and shows its share in
 * the centre. Hovering or focusing a segment or a legend row dims the others and shows its name,
 * share and count; with the ring focused, Left and Right move between segments and a polite live
 * region reads each one.
 */
export function DonutChart({
  data,
  title,
  description,
  total,
  totalLabel,
  formatValue = plain,
  valueLabel = "Count",
  legendValues = false,
  variant = "donut",
  legend = "side",
  showTitle = true,
  labels = false,
  lift = false,
  defaultActive,
  size = "sm",
  view = "chart",
  className,
}: DonutChartProps) {
  const folded = foldOther(data);
  const sum = folded.reduce((acc, datum) => acc + datum.value, 0) || 1;
  const segments = folded.map((datum, i) => ({
    ...datum,
    share: (datum.value / sum) * 100,
    color: datum.name === "Other" && i === 5 ? "var(--chart-other)" : chartColor(i + 1),
  }));
  const resting = defaultActive ?? null;
  const [active, setActive] = useState<string | null>(resting);
  const [spoken, setSpoken] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const { seen, animate, duration } = useChartMotion(root);
  const label =
    description ?? `${title}: ${segments.map((s) => `${s.name} ${percent(s.share)}`).join(", ")}`;
  const hovered = segments.find((s) => s.name === active);
  const pie = variant === "pie";

  if (view === "table") {
    return (
      <ChartTable
        title={title}
        columns={["Category", "Share", valueLabel]}
        rows={segments.map((s) => [s.name, percent(s.share), formatValue(s.value)])}
      />
    );
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!markKeys.includes(event.key)) return;
    const at = segments.findIndex((s) => s.name === active);
    const next = nextIndex(event.key, at < 0 ? null : at, segments.length);
    const segment = next === null ? undefined : segments[next];
    if (!segment) return;
    event.preventDefault();
    setActive(segment.name);
    setSpoken(`${segment.name}, ${percent(segment.share)}, ${formatValue(segment.value)}`);
  };
  const renderLabel = (props: PieLabelRenderProps) => {
    const segment = segments[props.index];
    if (!segment) return null;
    const cx = Number(props.cx);
    const cy = Number(props.cy);
    const radius = Number(props.outerRadius) + 14;
    const angle = (-Number(props.midAngle) * Math.PI) / 180;
    const x = cx + radius * Math.cos(angle);
    const y = cy + radius * Math.sin(angle);
    return (
      <text
        x={x}
        y={y}
        textAnchor={x >= cx ? "start" : "end"}
        dominantBaseline="central"
        className="text-xs"
      >
        <tspan className="fill-foreground font-medium">{segment.name}</tspan>
        <tspan className="fill-muted-foreground"> {percent(segment.share)}</tspan>
      </text>
    );
  };
  const centreValue = lift && hovered ? percent(hovered.share) : total;
  const centreLabel = lift && hovered ? hovered.name : totalLabel;
  const stacked = legend !== "side";

  return (
    <div
      data-slot="donut-chart"
      className={styles.donut({ class: [stacked && "flex-col gap-3", className] })}
    >
      <div
        className={
          labels ? "relative h-56 w-full min-w-0" : styles.donutPlot({ size, class: "mx-auto" })
        }
      >
        <div
          ref={root}
          role="img"
          aria-label={label}
          // biome-ignore lint/a11y/noNoninteractiveTabindex: the segments are explored with the arrow keys
          tabIndex={0}
          onKeyDown={onKeyDown}
          onBlur={() => setActive(resting)}
          className={styles.root({ class: "h-full rounded-full" })}
        >
          {seen ? (
            <PieChart responsive width="100%" height="100%" accessibilityLayer={false}>
              <Pie
                data={segments}
                dataKey="value"
                nameKey="name"
                innerRadius={pie ? 0 : labels ? "56%" : "74%"}
                outerRadius={labels ? "76%" : lift ? "92%" : "100%"}
                paddingAngle={pie ? 0 : 4}
                cornerRadius={pie ? 0 : 8}
                startAngle={90}
                endAngle={-270}
                stroke={pie ? "var(--surface)" : "none"}
                strokeWidth={pie ? 2 : 0}
                // The ring itself takes focus, so the sectors aren't a second set of stops.
                rootTabIndex={-1}
                isAnimationActive={animate}
                animationDuration={duration}
                label={labels ? renderLabel : false}
                labelLine={false}
                shape={(props) => {
                  const name = segments[props.index]?.name;
                  const dimmed = active !== null && active !== name;
                  const lifted = lift && active === name;
                  return (
                    <Sector
                      {...props}
                      outerRadius={Number(props.outerRadius) + (lifted ? 8 : 0)}
                      className={
                        dimmed
                          ? "opacity-(--opacity-placeholder-bar) transition-opacity"
                          : "transition-opacity"
                      }
                    />
                  );
                }}
                onMouseEnter={(_, i) => setActive(segments[i]?.name ?? null)}
                onMouseLeave={() => setActive(resting)}
              >
                {segments.map((s) => (
                  <Cell key={s.name} fill={s.color} />
                ))}
              </Pie>
            </PieChart>
          ) : null}
        </div>
        {centreValue && !pie ? (
          <div className={styles.donutCentre()} aria-hidden="true">
            <span className={styles.donutTotal()}>{centreValue}</span>
            {centreLabel ? <span className={styles.donutCaption()}>{centreLabel}</span> : null}
          </div>
        ) : null}
        {hovered && active !== resting ? (
          <div className="absolute start-1/2 -top-2 z-10 -translate-x-1/2 -translate-y-full rtl:translate-x-1/2">
            <ChartTooltip
              title={hovered.name}
              rows={[
                { label: "Share", value: `${hovered.share.toFixed(1)}%`, color: hovered.color },
                { label: valueLabel, value: formatValue(hovered.value) },
              ]}
            />
          </div>
        ) : null}
      </div>
      {legend === "side" ? (
        <div className={styles.legend({ class: showTitle ? undefined : "min-w-36" })}>
          {showTitle ? <p className="font-semibold text-base text-foreground">{title}</p> : null}
          <ul className="flex flex-col">
            {segments.map((s) => (
              <li
                key={s.name}
                // biome-ignore lint/a11y/noNoninteractiveTabindex: focusing a legend row shows its details
                tabIndex={0}
                data-dimmed={(active !== null && active !== s.name) || undefined}
                onMouseEnter={() => setActive(s.name)}
                onMouseLeave={() => setActive(resting)}
                onFocus={() => setActive(s.name)}
                onBlur={() => setActive(resting)}
                className={styles.legendRow()}
              >
                <span
                  aria-hidden="true"
                  className={styles.legendDot()}
                  style={{ background: s.color }}
                />
                <span>{s.name}</span>
                {legendValues ? (
                  <span className={styles.legendAmount()}>{formatValue(s.value)}</span>
                ) : null}
                <span
                  className={styles.legendValue({
                    class: legendValues ? "ms-0 min-w-8 text-end" : undefined,
                  })}
                >
                  {percent(s.share)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {legend === "bottom" ? (
        <NamesLegend
          label={`${title}, categories`}
          items={segments.map((s) => ({ key: s.name, label: s.name, color: s.color }))}
        />
      ) : null}
      <p aria-live="polite" className="sr-only">
        {spoken}
      </p>
    </div>
  );
}

/**
 * Several measures on one shape: each series is a 2 px outline with a 20% fill in its chart
 * colour, on a polygon, circle, dotted or no grid, with the measure names around it. Hovering or
 * focusing a measure shows every series' value for it; with the chart focused, Left and Right
 * move between measures and a polite live region reads them.
 */
export function RadarChart({
  data,
  index,
  series,
  title,
  description,
  formatValue = plain,
  gridType = "polygon",
  dots,
  max,
  legend,
  view = "chart",
  className,
}: RadarChartProps) {
  useDescriptionWarning(description);
  const root = useRef<HTMLDivElement>(null);
  const { seen, animate, duration } = useChartMotion(root);
  const [active, setActive] = useState<number | null>(null);
  const [spoken, setSpoken] = useState("");
  const shown = series.map((s, i) => ({ ...s, color: chartColor(s.color ?? i + 1) }));
  const measure = (i: number) => String(data[i]?.[index] ?? "");
  const first = shown[0];
  const label =
    description ??
    describeChart(
      title,
      first ? data.map((datum, i) => ({ label: measure(i), value: Number(datum[first.key]) })) : [],
      formatValue,
    );

  if (view === "table") {
    return (
      <ChartTable
        title={title}
        columns={[formatIndexHeading(index), ...shown.map((s) => s.label)]}
        rows={data.map((datum, i) => [
          measure(i),
          ...shown.map((s) => formatValue(Number(datum[s.key]))),
        ])}
      />
    );
  }

  const top =
    max ?? Math.max(0, ...data.flatMap((datum) => shown.map((s) => Number(datum[s.key]))));
  const marked = dots ?? gridType === "dots";
  const showLegend = legend ?? shown.length > 1;
  const activeDatum = active === null ? undefined : data[active];
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const next = nextIndex(event.key, active, data.length);
    if (next === active || next === null || !markKeys.includes(event.key)) return;
    event.preventDefault();
    setActive(next);
    const datum = data[next];
    setSpoken(
      [
        measure(next),
        ...shown.map((s) => `${s.label} ${formatValue(Number(datum?.[s.key]))}`),
      ].join(", "),
    );
  };

  return (
    <div data-slot="radar-chart" className={styles.polar({ class: ["h-72", className] })}>
      <div
        ref={root}
        role="img"
        aria-label={label}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the measures are explored with the arrow keys
        tabIndex={0}
        onKeyDown={onKeyDown}
        onBlur={() => setActive(null)}
        className={styles.root({ class: "min-h-0 flex-1" })}
      >
        <div className={styles.plot()}>
          {seen ? (
            <RechartsRadarChart
              data={data}
              responsive
              width="100%"
              height="100%"
              outerRadius="72%"
              accessibilityLayer={false}
              onMouseMove={(state: { activeTooltipIndex?: unknown }) => {
                const next = Number(state.activeTooltipIndex);
                if (state.activeTooltipIndex != null && !Number.isNaN(next)) setActive(next);
              }}
              onMouseLeave={() => setActive(null)}
            >
              {gridType === "none" ? null : (
                <PolarGrid
                  gridType={gridType === "circle" ? "circle" : "polygon"}
                  stroke="var(--border)"
                  strokeWidth={gridType === "dots" ? 2 : 1}
                  strokeDasharray={gridType === "dots" ? "0 6" : undefined}
                  strokeLinecap="round"
                />
              )}
              <PolarAngleAxis dataKey={index} tick={axisTick} axisLine={false} tickLine={false} />
              <PolarRadiusAxis domain={[0, top]} tick={false} axisLine={false} />
              <Tooltip cursor={false} isAnimationActive={false} content={() => null} />
              {shown.map((s) => (
                <Radar
                  key={s.key}
                  dataKey={s.key}
                  name={s.label}
                  stroke={s.color}
                  strokeWidth={2}
                  fill={s.color}
                  fillOpacity={0.2}
                  dot={(props) => {
                    const on = props.index === active;
                    const key = `${s.key}-${props.index}`;
                    if (!marked && !on) return <g key={key} />;
                    return (
                      <circle
                        key={key}
                        cx={props.cx}
                        cy={props.cy}
                        r={on ? 4 : 3}
                        fill={s.color}
                        stroke="var(--surface)"
                        strokeWidth={on ? 2 : 0}
                      />
                    );
                  }}
                  activeDot={false}
                  isAnimationActive={animate}
                  animationDuration={duration}
                />
              ))}
            </RechartsRadarChart>
          ) : null}
        </div>
        {activeDatum ? (
          <div className={styles.polarTooltip()}>
            <ChartTooltip
              title={measure(active ?? 0)}
              rows={shown.map((s) => ({
                label: s.label,
                value: formatValue(Number(activeDatum[s.key])),
                color: s.color,
              }))}
            />
          </div>
        ) : null}
      </div>
      {showLegend ? <NamesLegend label={`${title}, series`} items={shown} /> : null}
      <p aria-live="polite" className="sr-only">
        {spoken}
      </p>
    </div>
  );
}

/**
 * Progress toward a limit or goal: one ring filled to its share on a `--muted` track with the
 * share in the centre, one ring per goal (outermost first) with a legend, or with
 * `variant="half"` the parts of a total stacked along a half ring with the total in the centre.
 * Rings have rounded ends; a value above its max shows a full ring and the real share. With the
 * chart focused, Left and Right move between rings or parts and a polite live region reads each.
 */
export function RadialChart({
  data,
  variant = "full",
  max = 100,
  title,
  description,
  formatValue = plain,
  total,
  totalLabel,
  legend,
  view = "chart",
  className,
}: RadialChartProps) {
  useDescriptionWarning(description);
  const root = useRef<HTMLDivElement>(null);
  const { seen, animate, duration } = useChartMotion(root);
  const [active, setActive] = useState<number | null>(null);
  const [spoken, setSpoken] = useState("");
  const half = variant === "half";
  const sum = data.reduce((acc, datum) => acc + datum.value, 0) || 1;
  const parts = data.map((datum, i) => {
    const limit = datum.max ?? max;
    return {
      ...datum,
      key: `part${i}`,
      limit,
      share: half ? (datum.value / sum) * 100 : (datum.value / (limit || 1)) * 100,
      color: chartColor(i + 1),
    };
  });
  const single = !half && parts.length === 1;
  const legendAt = legend ?? (half ? "bottom" : single ? "none" : "side");
  const label =
    description ?? `${title}: ${parts.map((p) => `${p.name} ${percent(p.share)}`).join(", ")}`;

  if (view === "table") {
    return (
      <ChartTable
        title={title}
        columns={half ? ["Part", "Share", "Value"] : ["Goal", "Progress", "Value", "Max"]}
        rows={parts.map((p) =>
          half
            ? [p.name, percent(p.share), formatValue(p.value)]
            : [p.name, percent(p.share), formatValue(p.value), formatValue(p.limit)],
        )}
      />
    );
  }

  const readout = (i: number) => {
    const part = parts[i];
    if (!part) return "";
    const of = half ? "" : ` of ${formatValue(part.limit)}`;
    return `${part.name}, ${percent(part.share)}, ${formatValue(part.value)}${of}`;
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const next = nextIndex(event.key, active, parts.length);
    if (next === active || next === null || !markKeys.includes(event.key)) return;
    event.preventDefault();
    setActive(next);
    setSpoken(readout(next));
  };
  const dim = (i: number) =>
    active !== null && active !== i
      ? "opacity-(--opacity-placeholder-bar) transition-opacity"
      : "transition-opacity";
  const motion = { isAnimationActive: animate, animationDuration: duration, animationBegin: 0 };
  const centreValue = total ?? (single ? percent(parts[0]?.share ?? 0) : half ? plain(sum) : "");
  const marked = active === null ? undefined : parts[active];

  let plot: ReactNode = null;
  if (seen && half) {
    const row = Object.fromEntries(parts.map((p) => [p.key, p.value]));
    plot = (
      <RadialBarChart
        data={[row]}
        responsive
        width="100%"
        height="100%"
        cx="50%"
        cy="92%"
        innerRadius="117%"
        outerRadius="155%"
        startAngle={180}
        endAngle={0}
        accessibilityLayer={false}
        margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
      >
        <PolarAngleAxis type="number" domain={[0, sum]} tick={false} axisLine={false} />
        {parts.map((p, i) => (
          <RadialBar
            key={p.key}
            dataKey={p.key}
            stackId="total"
            fill={p.color}
            stroke="var(--surface)"
            strokeWidth={2}
            onMouseEnter={() => setActive(i)}
            onMouseLeave={() => setActive(null)}
            {...motion}
          >
            <Cell fill={p.color} className={dim(i)} />
          </RadialBar>
        ))}
      </RadialBarChart>
    );
  } else if (seen) {
    // Recharts draws the first ring innermost; the first goal belongs outermost.
    const rings = parts
      .map((p, i) => ({ name: p.name, value: Math.min(p.share, 100), i, color: p.color }))
      .reverse();
    plot = (
      <RadialBarChart
        data={rings}
        responsive
        width="100%"
        height="100%"
        innerRadius={single ? "80%" : "38%"}
        outerRadius="100%"
        barSize={single ? 16 : 12}
        startAngle={90}
        endAngle={-270}
        accessibilityLayer={false}
        margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
      >
        <PolarAngleAxis type="number" domain={[0, 100]} tick={false} axisLine={false} />
        <RadialBar
          dataKey="value"
          background={{ fill: "var(--muted)" }}
          cornerRadius={single ? 8 : 6}
          onMouseEnter={(_, i) => setActive(rings[i]?.i ?? null)}
          onMouseLeave={() => setActive(null)}
          {...motion}
        >
          {rings.map((ring) => (
            <Cell key={ring.name} fill={ring.color} className={dim(ring.i)} />
          ))}
        </RadialBar>
      </RadialBarChart>
    );
  }

  const items = parts.map((p) => ({ key: p.key, color: p.color, name: p.name, share: p.share }));

  return (
    <div
      data-slot="radial-chart"
      className={styles.polar({
        class: [legendAt === "side" && "flex-row flex-wrap items-center justify-center", className],
      })}
    >
      <div
        className={
          half
            ? "relative mx-auto h-36 w-60 max-w-full shrink-0"
            : "relative mx-auto size-48 shrink-0"
        }
      >
        <div
          ref={root}
          role="img"
          aria-label={label}
          // biome-ignore lint/a11y/noNoninteractiveTabindex: the rings are explored with the arrow keys
          tabIndex={0}
          onKeyDown={onKeyDown}
          onBlur={() => setActive(null)}
          className={styles.root({ class: half ? "h-full" : "h-full rounded-full" })}
        >
          <div className={styles.plot()}>{plot}</div>
        </div>
        {centreValue ? (
          <div
            aria-hidden="true"
            className={
              half
                ? "pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center text-center"
                : styles.donutCentre()
            }
          >
            <span className={styles.donutTotal()}>{centreValue}</span>
            {totalLabel ? <span className={styles.donutCaption()}>{totalLabel}</span> : null}
          </div>
        ) : null}
        {marked ? (
          <div className="absolute start-1/2 -top-2 z-10 -translate-x-1/2 -translate-y-full rtl:translate-x-1/2">
            <ChartTooltip
              title={marked.name}
              rows={[
                {
                  label: half ? "Share" : "Progress",
                  value: percent(marked.share),
                  color: marked.color,
                },
                {
                  label: "Value",
                  value: half
                    ? formatValue(marked.value)
                    : `${formatValue(marked.value)} of ${formatValue(marked.limit)}`,
                },
              ]}
            />
          </div>
        ) : null}
      </div>
      {legendAt === "side" ? (
        <ul aria-label={`${title}, goals`} className="flex min-w-36 flex-col gap-1 text-sm">
          {items.map((item) => (
            <li key={item.key} className="flex min-h-7 items-center gap-2 text-foreground">
              <span
                aria-hidden="true"
                className={styles.legendDot()}
                style={{ background: item.color }}
              />
              <span>{item.name}</span>
              <span className={styles.legendValue()}>{percent(item.share)}</span>
            </li>
          ))}
        </ul>
      ) : null}
      {legendAt === "bottom" ? (
        <NamesLegend
          label={`${title}, parts`}
          items={items.map((item) => ({
            key: item.key,
            label: `${item.name} ${percent(item.share)}`,
            color: item.color,
          }))}
        />
      ) : null}
      <p aria-live="polite" className="sr-only">
        {spoken}
      </p>
    </div>
  );
}

/** A small trend line with a soft fill and no axes, named by what the trend says. */
export function Sparkline({ data, color = 1, label, className }: SparklineProps) {
  const id = useId().replace(/:/g, "");
  const root = useRef<HTMLDivElement>(null);
  const solid = useSolidFill(root);
  const { seen, animate, duration } = useChartMotion(root);
  const points = data.map((value, i) => ({ i, value }));
  const stroke = chartColor(color);
  return (
    <div
      ref={root}
      role="img"
      aria-label={label}
      data-slot="sparkline"
      className={styles.sparkline({ className })}
    >
      {seen ? (
        <AreaChart
          data={points}
          responsive
          width="100%"
          height="100%"
          accessibilityLayer={false}
          margin={{ top: 4, right: 0, bottom: 0, left: 0 }}
        >
          <defs>
            <linearGradient id={`${id}-spark`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={stroke} stopOpacity={0.28} />
              <stop offset="100%" stopColor={stroke} stopOpacity={0} />
            </linearGradient>
          </defs>
          <YAxis hide domain={["dataMin", "dataMax"]} />
          <Area
            type="monotone"
            dataKey="value"
            stroke={stroke}
            strokeWidth={2}
            fill={solid ? stroke : `url(#${id}-spark)`}
            fillOpacity={solid ? 0.2 : 1}
            dot={false}
            activeDot={false}
            isAnimationActive={animate}
            animationDuration={duration}
          />
        </AreaChart>
      ) : null}
    </div>
  );
}
