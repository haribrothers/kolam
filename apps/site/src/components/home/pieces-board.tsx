"use client";

import { Button } from "@internal/ui/components/button";
import { Calendar, dateFromString } from "@internal/ui/components/calendar";
import { Kbd } from "@internal/ui/components/kbd";
import { Progress } from "@internal/ui/components/progress";
import { SegmentedControl } from "@internal/ui/components/segmented-control";
import { Select, SelectItem } from "@internal/ui/components/select";
import { Slider } from "@internal/ui/components/slider";
import { Toast } from "@internal/ui/components/toast";
import { focusRing } from "@internal/ui/system/control";
import { type CSSProperties, type ReactNode, useId, useState } from "react";
import { SearchIcon } from "../site/icons";
import { useSearchDialog } from "../site/search";
import { boardRadius, type Option, radiusVariables } from "./content";

type PlainDate = NonNullable<ReturnType<typeof dateFromString>>;

const november = dateFromString("2026-11-01") as PlainDate;
const eighteenth = dateFromString("2026-11-18") as PlainDate;

/** A piece on the board: a flat card. `tilt` turns pieces that hold no control, for texture. */
function Piece({
  className = "",
  tilt = "",
  children,
}: {
  className?: string;
  tilt?: string;
  children: ReactNode;
}) {
  return (
    <div
      data-slot="board-piece"
      className={`rounded-card border border-border bg-surface p-3 ${tilt} ${className}`}
    >
      {children}
    </div>
  );
}

export interface PiecesBoardProps {
  select: { label: string; options: Option[]; value: string };
}

/**
 * Working Kolam components on one board. The radius slider rewrites the board's radius tokens, so
 * every piece's corners follow it live.
 */
export function PiecesBoard({ select }: PiecesBoardProps) {
  const { openSearch } = useSearchDialog();
  const id = useId();
  const [radius, setRadius] = useState<number>(boardRadius.initial);
  const [plan, setPlan] = useState(select.value);
  const [range, setRange] = useState("week");
  const [day, setDay] = useState<PlainDate>(eighteenth);

  return (
    <div
      data-slot="pieces-board"
      data-radius-px={radius}
      style={radiusVariables(radius) as CSSProperties}
      className="relative grid grid-cols-[auto_minmax(0,1fr)] items-start gap-4 overflow-hidden rounded-2xl border border-border bg-muted bg-[radial-gradient(var(--border)_1px,transparent_1px)] bg-size-[20px_20px] p-4 sm:p-6 md:grid-cols-4 md:gap-x-10 md:gap-y-12 md:p-14"
    >
      <div className="flex gap-2 md:col-start-1 md:row-start-1 md:mt-3 md:ms-4">
        <Button>Publish</Button>
        <Button variant="outline">Preview</Button>
      </div>

      <div className="min-w-0 md:col-start-2 md:row-start-1">
        <label htmlFor={`${id}-select`} className="sr-only">
          {select.label}
        </label>
        <Select id={`${id}-select`} value={plan} onValueChange={setPlan}>
          {select.options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </Select>
      </div>

      <Piece className="col-span-2 flex flex-col gap-3 md:col-span-1 md:col-start-3 md:row-start-1 md:mt-4 md:w-full">
        <div className="flex items-center justify-between text-sm">
          <span id={`${id}-radius`} className="font-medium text-foreground">
            Radius
          </span>
          <output
            htmlFor={`${id}-radius-slider`}
            className="text-muted-foreground tabular-nums"
            data-slot="radius-value"
          >
            {radius} px
          </output>
        </div>
        <Slider
          id={`${id}-radius-slider`}
          aria-labelledby={`${id}-radius`}
          min={boardRadius.min}
          max={boardRadius.max}
          step={1}
          value={[radius]}
          onValueChange={(next) => setRadius(Array.isArray(next) ? (next[0] ?? radius) : next)}
        />
      </Piece>

      <button
        type="button"
        onClick={() => openSearch()}
        aria-keyshortcuts="Meta+K Control+K"
        className={`inline-flex h-control w-full items-center gap-2 rounded-control border border-input bg-background px-3 text-muted-foreground text-sm transition-colors duration-(--duration-fast) ease-standard hover:border-input-hover pointer-coarse:min-h-touch-min col-span-2 md:col-span-1 md:col-start-4 md:row-start-1 md:mt-2 ${focusRing}`}
      >
        <SearchIcon className="size-icon-md shrink-0" />
        <span>Search docs</span>
        <Kbd keys={["mod", "K"]} className="ms-auto" />
      </button>

      <div className="col-span-2 md:col-span-1 md:col-start-3 md:row-start-2 md:mt-10 md:ms-6">
        <SegmentedControl
          aria-label="Calendar range"
          options={[
            { value: "week", label: "Week" },
            { value: "month", label: "Month" },
            { value: "year", label: "Year" },
          ]}
          value={range}
          onValueChange={setRange}
        />
      </div>

      <Piece
        tilt="md:rotate-[0.6deg]"
        className="col-span-2 md:col-span-1 md:col-start-1 md:row-start-2 md:ms-8 md:w-[calc(100%+2rem)]"
      >
        <Progress value={64} label="Uploading logo.svg" />
      </Piece>

      <Piece className="col-span-2 justify-self-start max-[479px]:hidden md:col-span-1 md:col-start-4 md:row-span-2 md:row-start-2 md:-mt-4 md:justify-self-end">
        <Calendar
          aria-label="November"
          locale="en-US"
          weekStartsOn={1}
          defaultMonth={november}
          selected={day}
          onSelect={(value) => setDay(value as PlainDate)}
        />
      </Piece>

      <div className="col-span-2 md:col-span-1 md:col-start-2 md:row-start-3 md:-mt-6 md:ms-6">
        <div className="inline-block md:-rotate-[0.8deg]">
          <Toast variant="success" title="Theme published" className="w-auto" />
        </div>
      </div>
    </div>
  );
}
