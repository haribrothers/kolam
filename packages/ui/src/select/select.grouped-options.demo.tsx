"use client";

import { Label } from "../label";
import { Select, SelectGroup, SelectItem, SelectSeparator } from ".";

export function SelectGroupedOptionsDemo() {
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-2">
      <Label htmlFor="select-grouped-time-zone">Time zone</Label>
      <Select
        id="select-grouped-time-zone"
        defaultValue="asia-kolkata"
        aria-describedby="select-grouped-hint"
      >
        <SelectGroup label="Asia">
          <SelectItem value="asia-kolkata" description="UTC+5:30">
            Chennai, Kolkata, Mumbai
          </SelectItem>
          <SelectItem value="asia-singapore" description="UTC+8">
            Singapore
          </SelectItem>
          <SelectItem value="asia-tokyo" description="UTC+9">
            Tokyo
          </SelectItem>
        </SelectGroup>
        <SelectSeparator />
        <SelectGroup label="Europe">
          <SelectItem value="europe-london" description="UTC+0">
            London
          </SelectItem>
          <SelectItem value="europe-berlin" description="UTC+1">
            Berlin, Paris
          </SelectItem>
        </SelectGroup>
        <SelectSeparator />
        <SelectGroup label="Americas">
          <SelectItem value="america-new-york" description="UTC−5">
            New York
          </SelectItem>
          <SelectItem value="america-los-angeles" description="UTC−8">
            Los Angeles
          </SelectItem>
        </SelectGroup>
      </Select>
      <p id="select-grouped-hint" className="text-muted-foreground text-xs">
        Reminders and reports use this time zone.
      </p>
    </div>
  );
}
