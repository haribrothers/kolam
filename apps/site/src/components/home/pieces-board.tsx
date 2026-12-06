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
import { boardRadius, floating, type Option, radiusVariables } from "./content";
import { CheckIcon } from "./icons";
import { MotionScope } from "./motion";
import { plainToast } from "./styles";

type PlainDate = NonNullable<ReturnType<typeof dateFromString>>;
type DateRange = { from: PlainDate; to?: PlainDate };

const november = dateFromString("2026-11-01") as PlainDate;
const eighteenth = dateFromString("2026-11-18") as PlainDate;
const twentyFirst = dateFromString("2026-11-21") as PlainDate;

/** The floating frame of a piece that has none of its own. */
const frame = "rounded-card border border-border bg-popover shadow-overlay";
/** On a phone the board's buttons are the small size, so two fit beside the select. */
const compactOnPhone = "max-lg:h-control-sm max-lg:px-3";

/**
 * A piece floating on the board. It bobs at its own pace and holds still while someone points at
 * it or works inside it.
 */
function Piece({
  pace,
  className,
  children,
}: {
  pace: Record<string, string | number>;
  className: string;
  children: ReactNode;
}) {
  return (
    <div
      data-slot="board-piece"
      style={pace as CSSProperties}
      className={`home-bob home-bob-hold absolute ${className}`}
    >
      {children}
    </div>
  );
}

export interface PiecesBoardProps {
  select: { label: string; options: Option[]; value: string };
}

/**
 * Working Kolam components floating on one board. The radius slider rewrites the board's radius
 * tokens, so every piece's corners follow it live. A phone shows six of the eight pieces.
 */
export function PiecesBoard({ select }: PiecesBoardProps) {
  const { openSearch } = useSearchDialog();
  const id = useId();
  const [radius, setRadius] = useState<number>(boardRadius.initial);
  const [plan, setPlan] = useState(select.value);
  const [range, setRange] = useState("week");
  const [days, setDays] = useState<DateRange>({ from: eighteenth, to: twentyFirst });

  return (
    <MotionScope
      data-slot="pieces-board"
      data-radius-px={radius}
      style={radiusVariables(radius) as CSSProperties}
      className="home-board-dots relative h-[23.75rem] overflow-hidden rounded-3xl bg-inset-ground lg:h-[27.5rem] lg:overflow-visible"
    >
      <Piece
        pace={floating(9)}
        className="start-4 top-[1.375rem] flex gap-1.5 lg:start-[6%] lg:top-15 lg:gap-2"
      >
        <Button className={compactOnPhone}>Publish</Button>
        {/* The narrowest phones have room for one button beside the select. */}
        <Button variant="outline" className={`max-[374px]:hidden ${compactOnPhone}`}>
          Preview
        </Button>
      </Piece>

      <Piece
        pace={floating(11, 4)}
        className="end-[4%] top-[1.375rem] flex w-[9.375rem] flex-col gap-1.5 max-[359px]:w-30 lg:start-[30%] lg:end-auto lg:top-10 lg:w-50"
      >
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
        {/* A picture of the open list under the trigger; the real list opens from the trigger. */}
        <ul
          aria-hidden="true"
          data-slot="select-preview"
          className="rounded-overlay border border-border bg-popover p-1 text-foreground text-sm shadow-overlay"
        >
          {select.options.map((option) => (
            <li
              key={option.value}
              className={`flex items-center gap-1.5 rounded-badge px-2 py-1.5 ${option.value === plan ? "bg-hover font-medium" : ""}`}
            >
              {option.value === plan ? <CheckIcon className="size-icon-sm" /> : null}
              {option.label}
            </li>
          ))}
        </ul>
      </Piece>

      <Piece
        pace={floating(10, 2, -1)}
        className={`start-3.5 top-[5.625rem] flex w-34 flex-col gap-2.5 px-3.5 py-2.5 lg:start-[56%] lg:top-[4.375rem] lg:w-55 ${frame}`}
      >
        <div className="flex items-center justify-between text-sm">
          <span id={`${id}-radius`} className="text-foreground">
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

      <Piece pace={floating(8, 6)} className="start-[79%] top-[2.875rem] max-lg:hidden">
        <button
          type="button"
          onClick={() => openSearch()}
          aria-keyshortcuts="Meta+K Control+K"
          className={`inline-flex h-control-lg cursor-pointer items-center gap-2.5 whitespace-nowrap px-3.5 text-muted-foreground text-sm transition-colors duration-(--duration-fast) ease-standard hover:text-foreground ${frame} ${focusRing}`}
        >
          <SearchIcon className="size-icon-md shrink-0" />
          <span>Search docs</span>
          <Kbd keys={["mod", "K"]} className="ms-4" />
        </button>
      </Piece>

      <Piece
        pace={floating(12, 3, 1)}
        className={`end-[7%] top-[15.625rem] w-46 px-3.5 py-2.5 lg:start-[8%] lg:end-auto lg:top-[14.375rem] lg:w-55 ${frame}`}
      >
        <Progress
          value={64}
          label="Uploading logo.svg"
          className="[&_[data-slot=progress-indicator]]:bg-accent"
        />
      </Piece>

      <Piece
        pace={floating(9, 5)}
        className="start-[1.125rem] top-[12.25rem] rounded-control shadow-overlay lg:start-[58%] lg:top-[15.625rem]"
      >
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
      </Piece>

      <Piece pace={floating(13, 7, 2)} className="start-[78%] top-[13.125rem] max-lg:hidden">
        {/* Drawn at three quarters of its size, so the whole month fits on the board. */}
        <div className={`p-2 [zoom:0.75] ${frame}`}>
          <Calendar
            aria-label="November"
            mode="range"
            locale="en-US"
            weekStartsOn={1}
            defaultMonth={november}
            today={eighteenth}
            selected={days}
            onSelect={(value) => setDays(value as DateRange)}
          />
        </div>
      </Piece>

      <Piece
        pace={floating(10, 1, -1)}
        className="start-[1.375rem] top-[19.875rem] lg:start-[33%] lg:top-[20.625rem]"
      >
        <Toast variant="success" title="Theme published" className={plainToast} />
      </Piece>
    </MotionScope>
  );
}
