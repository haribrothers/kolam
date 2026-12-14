"use client";

import { useState } from "react";
import { Temporal } from "temporal-polyfill";
import { TimePicker, type TimePickerProps } from ".";

export function TimePickerDemo(preview: Partial<TimePickerProps>) {
  const [start, setStart] = useState<Temporal.PlainTime | null>(
    () => new Temporal.PlainTime(9, 30),
  );
  return (
    <div className="flex max-w-sm flex-col gap-6">
      <div className="flex flex-col gap-2">
        <span id="time-picker-demo-start" className="font-medium text-sm">
          Starts at
        </span>
        <TimePicker
          aria-labelledby="time-picker-demo-start"
          value={start}
          onValueChange={setStart}
          step={5}
          {...preview}
        />
        <p className="text-muted-foreground text-xs">
          {start ? `Chosen: ${start.toString({ smallestUnit: "minute" })}` : "No time chosen"}
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <span id="time-picker-demo-end" className="font-medium text-sm">
          Ends at
        </span>
        <TimePicker
          aria-labelledby="time-picker-demo-end"
          variant="list"
          hourCycle={12}
          defaultValue={new Temporal.PlainTime(10, 0)}
        />
      </div>
      <div className="flex flex-col gap-2">
        <span id="time-picker-demo-reminder" className="font-medium text-sm">
          Daily reminder (24-hour)
        </span>
        <TimePicker
          aria-labelledby="time-picker-demo-reminder"
          hourCycle={24}
          defaultValue={new Temporal.PlainTime(21, 30)}
        />
      </div>
    </div>
  );
}
