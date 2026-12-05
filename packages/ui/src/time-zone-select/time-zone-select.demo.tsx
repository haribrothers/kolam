"use client";

import { useState } from "react";
import { TimeZoneSelect } from ".";

export function TimeZoneSelectDemo() {
  const [zone, setZone] = useState("Asia/Kolkata");
  return (
    <div className="flex max-w-sm flex-col gap-6">
      <div className="flex flex-col gap-2">
        <label htmlFor="time-zone-select-demo-zone" className="font-medium text-sm">
          Time zone
        </label>
        <TimeZoneSelect id="time-zone-select-demo-zone" value={zone} onValueChange={setZone} />
        <p className="text-muted-foreground text-xs">Meetings are shown in {zone}.</p>
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="time-zone-select-demo-clock" className="font-medium text-sm">
          Teammate's time zone
        </label>
        <TimeZoneSelect
          id="time-zone-select-demo-clock"
          defaultValue="Europe/London"
          showCurrentTime
        />
      </div>
    </div>
  );
}
