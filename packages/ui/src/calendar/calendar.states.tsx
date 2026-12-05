"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { Temporal } from "temporal-polyfill";
import { Calendar } from ".";

const day = (iso: string) => Temporal.PlainDate.from(iso);
const today = day("2026-11-12");
const shared = { today, locale: "en-GB", defaultMonth: today } as const;

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

/** Marks one day as keyboard-focused, so the focus ring shows in captures. */
function FocusedDay({ date, children }: { date: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.querySelector(`[data-date="${date}"]`)?.setAttribute("data-state-focus", "");
  }, [date]);
  return <div ref={box}>{children}</div>;
}

/**
 * Every state on the Calendar sheet: a single pick with disabled days, a range, a focused day and
 * today alone. Today is 12 November 2026.
 */
export function CalendarStates() {
  return (
    <div className="grid max-w-5xl grid-cols-2 gap-4 lg:grid-cols-4">
      <Panel label="single">
        <Calendar
          {...shared}
          aria-label="Single"
          selected={day("2026-11-18")}
          onSelect={() => {}}
          disabled={(date) => date.month === 11 && (date.day === 5 || date.day === 6)}
        />
      </Panel>
      <Panel label="range">
        <Calendar
          {...shared}
          aria-label="Range"
          mode="range"
          selected={{ from: day("2026-11-09"), to: day("2026-11-14") }}
          onSelect={() => {}}
        />
      </Panel>
      <Panel label="focus">
        <FocusedDay date="2026-11-20">
          <Calendar
            {...shared}
            aria-label="Focus"
            selected={day("2026-11-18")}
            onSelect={() => {}}
          />
        </FocusedDay>
      </Panel>
      <Panel label="today only">
        <Calendar {...shared} aria-label="Today only" onSelect={() => {}} />
      </Panel>
      <Panel label="multiple">
        <Calendar
          {...shared}
          aria-label="Multiple"
          mode="multiple"
          selectedDates={[day("2026-11-03"), day("2026-11-17"), day("2026-11-24")]}
          onSelect={() => {}}
        />
      </Panel>
      <div className="col-span-2 lg:col-span-3">
        <Panel label="two months">
          <Calendar
            {...shared}
            aria-label="Two months"
            mode="range"
            months={2}
            selected={{ from: day("2026-11-27"), to: day("2026-12-03") }}
            onSelect={() => {}}
          />
        </Panel>
      </div>
    </div>
  );
}
