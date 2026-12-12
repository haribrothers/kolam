"use client";

import { Calendar } from "@internal/ui/components/calendar";
import { formatRange } from "@internal/ui/components/date-range-picker";
import { Icon } from "@internal/ui/components/icon";
import { useRef } from "react";
import { Temporal } from "temporal-polyfill";
import type { BentoTile } from "../content";
import { type Beat, type LoopScript, Pointer, useLoop } from "../motion";
import { Tile } from "./tile";

interface DateState {
  start: number | null;
  end: number | null;
}

const day = (n: number) => Temporal.PlainDate.from({ year: 2026, month: 12, day: n });
const dayTarget = (n: number) => `[data-date="${day(n).toString()}"]`;

/** The picker's task: the 12th starts the range, the 18th ends it and the field shows it. */
export const dateScript: LoopScript<DateState> = {
  initial: { start: null, end: null },
  finished: { start: 12, end: 18 },
  length: 10_000,
  beats: [
    { at: 0, point: "rest" },
    { at: 700, point: dayTarget(12) },
    { at: 1300, press: true, set: { start: 12 } },
    { at: 1900, point: dayTarget(18) },
    { at: 2500, press: true, set: { end: 18 } },
    { at: 3300, point: "rest" },
  ] satisfies Beat<DateState>[],
};

/** What the field shows for the range so far. */
export function rangeText({ start, end }: DateState): string {
  if (start === null) return "Pick a date range";
  if (end === null)
    return `${formatRange({ from: day(start), to: day(start) }, "en-GB").split(" – ")[0]} –`;
  return formatRange({ from: day(start), to: day(end) }, "en-GB");
}

/**
 * The date range picker tile: the picker's field and its open calendar, drawn with the real
 * Calendar in range mode and the picker's own range format. Two presses pick the range.
 */
export function DateTile({ tile }: { tile: BentoTile }) {
  const picture = useRef<HTMLDivElement>(null);
  const frame = useLoop(picture, dateScript);
  const { start, end } = frame.state;
  const selected =
    start === null ? undefined : { from: day(start), to: end === null ? undefined : day(end) };
  return (
    <Tile
      tile={tile}
      pictureRef={picture}
      playing={frame.playing}
      className="xl:col-span-4"
      pictureClassName="max-md:h-[21.5rem]"
    >
      <div className="absolute inset-x-6 top-0 flex flex-col gap-2">
        <div
          data-slot="range-field"
          data-filled={start === null ? undefined : ""}
          className="flex h-[var(--control-h)] items-center gap-2 rounded-control border border-input bg-surface px-3 text-sm text-placeholder transition-[border-color,box-shadow] duration-(--duration-fast) ease-standard data-filled:border-ring data-filled:text-foreground data-filled:shadow-focus-halo"
        >
          <Icon name="calendar" className="text-muted-foreground" />
          <span className="truncate">{rangeText(frame.state)}</span>
        </div>
        <div className="rounded-overlay border border-border bg-popover p-3 shadow-overlay">
          <Calendar
            mode="range"
            selected={selected}
            onSelect={() => {}}
            defaultMonth={day(1)}
            today={day(11)}
            weekStartsOn={1}
            locale="en-GB"
            aria-label="December 2026"
            className="[&_table]:w-full [&_td>*]:w-full"
          />
        </div>
      </div>
      <span data-target="rest" className="absolute end-10 bottom-8 size-px" />
      <Pointer scope={picture} frame={frame} />
    </Tile>
  );
}
