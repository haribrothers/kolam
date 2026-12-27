"use client";

import { useState } from "react";
import { WheelPicker } from ".";

const days = ["Mon 22", "Tue 23", "Wed 24", "Thu 25", "Fri 26", "Sat 27", "Sun 28"];
const hours = Array.from({ length: 12 }, (_, at) => String(at + 1));
const minutes = Array.from({ length: 12 }, (_, at) => String(at * 5).padStart(2, "0"));

/** Booking a table: a day wheel, then a time made of three wheels side by side. */
export function WheelPickerDemo() {
  const [day, setDay] = useState("Wed 24");
  const [time, setTime] = useState({ hour: "7", minute: "30", half: "PM" });
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex items-stretch gap-2 rounded-card border border-border bg-surface p-2">
        <WheelPicker
          label="Day"
          options={days}
          value={day}
          onValueChange={setDay}
          className="w-28"
          data-testid="wheel-day"
        />
        <WheelPicker
          label="Hour"
          options={hours}
          value={time.hour}
          onValueChange={(hour) => setTime((now) => ({ ...now, hour }))}
          loop
          className="w-16"
        />
        <WheelPicker
          label="Minute"
          options={minutes}
          value={time.minute}
          onValueChange={(minute) => setTime((now) => ({ ...now, minute }))}
          loop
          className="w-16"
        />
        <WheelPicker
          label="AM or PM"
          options={["AM", "PM"]}
          value={time.half}
          onValueChange={(half) => setTime((now) => ({ ...now, half }))}
          className="w-16"
        />
      </div>
      <p className="m-0 text-muted-foreground text-sm" data-testid="wheel-choice">
        {day} at {time.hour}:{time.minute} {time.half}
      </p>
    </div>
  );
}
