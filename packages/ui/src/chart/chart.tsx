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
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceDot,
  ReferenceLine,
  Tooltip,
  XAxis,
  YAxis,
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
  type SparklineProps,
} from "./styles";

const styles = chartStyles();

/** The colour of series slot `n` (1 to 5); anything past the fifth is "Other". */
export const chartColor = (slot: number) =>
  slot >= 1 && slot <= 5 ? `var(--chart-${slot})` : "var(--chart-other)";

const plain = (value: number) => value.toLocaleString();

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

/** Whether `--chart-fill-style` is `solid`: flat tints in place of gradients. */
function useSolidFill(element: RefObject<HTMLElement | null>): boolean {
  const [solid, setSolid] = useState(false);
  useEffect(() => {
    const node = element.current;
    if (node) {
      setSolid(getComputedStyle(node).getPropertyValue("--chart-fill-style").trim() === "solid");
    }
  });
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
export function ChartTooltip({ title, rows }: ChartTooltipProps) {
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
    </div>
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

/** The tick values to label: every point, or every other one from the first. */
function tickValues(data: ChartProps["data"], index: string, ticks: ChartProps["ticks"]) {
  const values = data.map((datum) => datum[index] as string | number);
  const step = ticks === "alternate" ? 2 : typeof ticks === "number" ? Math.max(1, ticks) : 1;
  return values.filter((_, i) => i % step === 0);
}

const axisTick = { fill: "var(--muted-foreground)", fontSize: 12 };

/**
 * A "number first" chart on Recharts with Kolam's defaults: 2 px monotone lines, bars with 4 px
 * rounded tops and a 2 px gap, a dashed horizontal grid, quiet axes with no lines, and series
 * colours from `--chart-1` on. It is an image named by `description` that takes focus: Left and
 * Right move a mark point by point, Home and End jump to the ends, and a polite live region reads
 * the marked point.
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
  const headline = onActiveIndexChange !== undefined;
  const setActive = (next: number | null) => {
    setOwnActive(next);
    onActiveIndexChange?.(next);
  };
  const shown = series
    .map((s, i) => ({ ...s, color: chartColor(i + 1), gradient: `${id}-fill-${i + 1}` }))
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
    if (next === active || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    setActive(next);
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

  const markIndex = active ?? (highlightLast ? data.length - 1 : null);
  const markDatum = markIndex === null ? undefined : data[markIndex];
  const common = {
    data,
    responsive: true,
    width: "100%" as const,
    height: "100%" as const,
    accessibilityLayer: false,
    margin: { top: 12, right: 12, bottom: 0, left: yAxis ? 0 : 12 },
    onMouseMove: (state: { activeTooltipIndex?: unknown }) => {
      const next = Number(state.activeTooltipIndex);
      if (!Number.isNaN(next) && state.activeTooltipIndex !== undefined && next !== active) {
        setActive(next);
      }
    },
    onMouseLeave: () => setActive(null),
  };
  const axes = (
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
        tickFormatter={formatAxis ?? formatValue}
        axisLine={false}
        tickLine={false}
        tick={axisTick}
        width={44}
        tickCount={4}
      />
      <Tooltip
        isAnimationActive={false}
        cursor={false}
        content={({ active: on, label: at }) =>
          headline || !on || markDatum === undefined ? null : (
            <ChartTooltip
              title={formatIndex(at as string | number)}
              rows={shown.map((s) => ({
                label: s.label,
                value: formatValue(Number(markDatum[s.key])),
                color: s.color,
              }))}
            />
          )
        }
      />
    </>
  );
  const gradients = (
    <defs>
      {shown.map((s) =>
        type === "bar" ? (
          <linearGradient key={s.key} id={s.gradient} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={s.color} stopOpacity={1} />
            <stop offset="100%" stopColor={s.color} stopOpacity={0.15} />
          </linearGradient>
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
            y={Number(markDatum[s.key])}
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
            y={Number(markDatum[s.key])}
            r={4}
            fill={s.color}
            stroke="var(--surface)"
            strokeWidth={2}
          />
        ))}
      </>
    ) : null;
  const motion = { isAnimationActive: animate, animationDuration: duration, animationBegin: 0 };

  let plot: ReactNode = null;
  if (seen && type === "bar") {
    plot = (
      <BarChart {...common} barCategoryGap={2} barGap={2}>
        {gradients}
        {axes}
        {shown.map((s) => (
          <Bar key={s.key} dataKey={s.key} name={s.label} radius={[4, 4, 0, 0]} {...motion}>
            {data.map((_, i) => {
              const full = solid || (solidFrom !== undefined && i >= solidFrom);
              const dimmed = active !== null && active !== i;
              return (
                <Cell
                  key={i}
                  fill={full ? s.color : `url(#${s.gradient})`}
                  className={dimmed ? "opacity-(--opacity-placeholder-bar)" : undefined}
                />
              );
            })}
          </Bar>
        ))}
      </BarChart>
    );
  } else if (seen && type === "line") {
    plot = (
      <LineChart {...common}>
        {axes}
        {shown.map((s) => (
          <Line
            key={s.key}
            type="monotone"
            dataKey={s.key}
            name={s.label}
            stroke={s.color}
            strokeWidth={2}
            dot={false}
            activeDot={false}
            {...motion}
          />
        ))}
        {crosshair}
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
            type="monotone"
            dataKey={s.key}
            name={s.label}
            stroke={s.color}
            strokeWidth={2}
            fill={solid ? s.color : `url(#${s.gradient})`}
            fillOpacity={solid ? 0.2 : 1}
            dot={false}
            activeDot={false}
            {...motion}
          />
        ))}
        {crosshair}
      </AreaChart>
    );
  }

  // From the fourth series on, colours alone can't be told apart (--chart-4 is 2.1:1 on white),
  // so each series is named in a legend with its latest value.
  const legend = shown.length >= legendFrom;
  const latest = data[data.length - 1];

  return (
    <div className={legend ? styles.withLegend({ class: className }) : className}>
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
        className={styles.root({ class: legend ? "min-h-0 flex-1" : "h-full" })}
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
 * the centre, and a legend with each share right-aligned. Hovering or focusing a segment or a
 * legend row dims the others and shows its name, share and count.
 */
export function DonutChart({
  data,
  title,
  description,
  total,
  totalLabel,
  formatValue = plain,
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
  const [active, setActive] = useState<string | null>(null);
  const label =
    description ??
    `${title}: ${segments.map((s) => `${s.name} ${Math.round(s.share)}%`).join(", ")}`;
  const hovered = segments.find((s) => s.name === active);

  if (view === "table") {
    return (
      <ChartTable
        title={title}
        columns={["Category", "Share", "Count"]}
        rows={segments.map((s) => [s.name, `${Math.round(s.share)}%`, formatValue(s.value)])}
      />
    );
  }

  return (
    <div data-slot="donut-chart" className={styles.donut({ className })}>
      <div className={styles.donutPlot()}>
        <div role="img" aria-label={label} className="h-full w-full">
          <PieChart responsive width="100%" height="100%" accessibilityLayer={false}>
            <Pie
              data={segments}
              dataKey="value"
              nameKey="name"
              innerRadius="74%"
              outerRadius="100%"
              paddingAngle={4}
              cornerRadius={8}
              startAngle={90}
              endAngle={-270}
              stroke="none"
              // The legend rows take focus and show each segment, so the ring isn't a second,
              // unlabelled stop.
              rootTabIndex={-1}
              isAnimationActive={false}
              onMouseEnter={(_, i) => setActive(segments[i]?.name ?? null)}
              onMouseLeave={() => setActive(null)}
            >
              {segments.map((s) => (
                <Cell
                  key={s.name}
                  fill={s.color}
                  className={
                    active !== null && active !== s.name
                      ? "opacity-(--opacity-placeholder-bar) transition-opacity"
                      : "transition-opacity"
                  }
                />
              ))}
            </Pie>
          </PieChart>
        </div>
        {total ? (
          <div className={styles.donutCentre()} aria-hidden="true">
            <span className={styles.donutTotal()}>{total}</span>
            {totalLabel ? <span className={styles.donutCaption()}>{totalLabel}</span> : null}
          </div>
        ) : null}
        {hovered ? (
          <div className="absolute start-1/2 -top-2 z-10 -translate-x-1/2 -translate-y-full rtl:translate-x-1/2">
            <ChartTooltip
              title={hovered.name}
              rows={[
                { label: "Share", value: `${hovered.share.toFixed(1)}%`, color: hovered.color },
                { label: "Count", value: formatValue(hovered.value) },
              ]}
            />
          </div>
        ) : null}
      </div>
      <div className={styles.legend()}>
        <p className="font-semibold text-base text-foreground">{title}</p>
        <ul className="flex flex-col">
          {segments.map((s) => (
            <li
              key={s.name}
              // biome-ignore lint/a11y/noNoninteractiveTabindex: focusing a legend row shows its details
              tabIndex={0}
              data-dimmed={(active !== null && active !== s.name) || undefined}
              onMouseEnter={() => setActive(s.name)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(s.name)}
              onBlur={() => setActive(null)}
              className={styles.legendRow()}
            >
              <span
                aria-hidden="true"
                className={styles.legendDot()}
                style={{ background: s.color }}
              />
              <span>{s.name}</span>
              <span className={styles.legendValue()}>{`${Math.round(s.share)}%`}</span>
            </li>
          ))}
        </ul>
      </div>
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
