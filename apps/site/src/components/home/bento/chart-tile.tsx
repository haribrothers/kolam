"use client";

import { Badge } from "@internal/ui/components/badge";
import { Chart } from "@internal/ui/components/chart";
import { NumberTicker } from "@internal/ui/components/number-ticker";
import { SegmentedControl } from "@internal/ui/components/segmented-control";
import { useRef } from "react";
import type { BentoTile } from "../content";
import { type Beat, type LoopScript, Pointer, useLoop } from "../motion";
import { Tile } from "./tile";

/** The three ranges: their revenue curve (in thousands), the total and the change. */
export const ranges = [
  {
    label: "7D",
    total: 48_210,
    change: "+8.2%",
    series: [22, 24, 23, 27, 26, 30, 29, 33, 31, 35, 38, 41],
  },
  {
    label: "30D",
    total: 132_940,
    change: "+14.6%",
    series: [18, 21, 20, 24, 27, 26, 31, 30, 34, 37, 36, 41],
  },
  {
    label: "90D",
    total: 371_580,
    change: "+31.9%",
    series: [9, 12, 14, 13, 17, 19, 22, 21, 26, 30, 33, 41],
  },
] as const;

interface ChartState {
  range: 0 | 1 | 2;
}

/** The chart's task: 90D is pressed, the curve follows and the headline rolls to the new total. */
export const chartScript: LoopScript<ChartState> = {
  initial: { range: 1 },
  finished: { range: 2 },
  length: 10_000,
  beats: [
    { at: 0, point: "rest" },
    { at: 800, point: "range-2" },
    { at: 1400, press: true, set: { range: 2 } },
    { at: 2100, point: "rest" },
    { at: 6400, point: "range-1" },
    { at: 7000, press: true, set: { range: 1 } },
    { at: 7700, point: "rest" },
  ] satisfies Beat<ChartState>[],
};

/**
 * The chart tile: a revenue card, number first, drawn with the real Chart, Segmented control and
 * Number ticker. Switching the range rolls the headline to the new total.
 */
export function ChartTile({ tile }: { tile: BentoTile }) {
  const picture = useRef<HTMLDivElement>(null);
  const frame = useLoop(picture, chartScript);
  const range = ranges[frame.state.range];
  return (
    <Tile
      tile={tile}
      pictureRef={picture}
      playing={frame.playing}
      className="xl:col-span-4"
      pictureClassName="max-md:h-[18.75rem]"
    >
      <div className="absolute inset-x-6 top-9 bottom-0 flex flex-col">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-medium text-[0.8125rem] text-faint-foreground">Revenue</p>
            <p className="mt-1 flex items-baseline font-semibold text-[2.5rem] text-foreground leading-[1.1] tracking-[-0.03em] tabular-nums">
              <span className="me-1.5 font-medium text-[1.625rem] text-faint-foreground">$</span>
              <NumberTicker value={range.total} />
            </p>
            <Badge variant="success" className="mt-1.5 rounded-full">
              {range.change}
            </Badge>
          </div>
          <SegmentedControl
            size="sm"
            aria-label="Range"
            value={range.label}
            options={ranges.map((option, index) => ({
              value: option.label,
              label: <span data-target={`range-${index}`}>{option.label}</span>,
            }))}
          />
        </div>
        <div className="mt-auto mb-10 h-42 [&_[class*=recharts-cartesian-axis]]:hidden [&_.recharts-cartesian-grid]:hidden">
          <Chart
            title="Revenue"
            description={`Revenue over ${range.label}, up ${range.change}`}
            data={range.series.map((value, index) => ({ point: index + 1, revenue: value }))}
            index="point"
            series={[{ key: "revenue", label: "Revenue" }]}
            yAxis={false}
            highlightLast
            className="h-full"
          />
        </div>
      </div>
      <span data-target="rest" className="absolute end-12 top-28 size-px" />
      <Pointer scope={picture} frame={frame} />
    </Tile>
  );
}
