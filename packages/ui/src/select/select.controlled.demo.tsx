"use client";

import { useState } from "react";
import { Label } from "../label";
import { Select, SelectItem } from ".";

const samples: Record<string, string> = {
  "day-month-year": "6 December 2026",
  "month-day-year": "December 6, 2026",
  iso: "2026-12-06",
};

export function SelectControlledDemo() {
  const [format, setFormat] = useState("day-month-year");
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="select-controlled-format">Date format</Label>
        <Select id="select-controlled-format" value={format} onValueChange={setFormat}>
          <SelectItem value="day-month-year">Day, month, year</SelectItem>
          <SelectItem value="month-day-year">Month, day, year</SelectItem>
          <SelectItem value="iso">Year-month-day</SelectItem>
        </Select>
      </div>
      <dl className="rounded-card border border-border bg-surface p-4 text-sm">
        <dt className="text-muted-foreground">Invoices will show dates as</dt>
        <dd className="font-medium">{samples[format]}</dd>
      </dl>
    </div>
  );
}
