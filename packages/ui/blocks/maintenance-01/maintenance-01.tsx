"use client";

import { useEffect, useState } from "react";
import { Badge } from "../../src/badge";
import { Button } from "../../src/button";
import { Card } from "../../src/card";
import { EmptyState } from "../../src/empty-state";
import { lumen } from "./sample-data";
import { timeLeft, windowText } from "./window";

export interface Maintenance01Props {
  title?: string;
  /** The app that will be read-only. */
  product?: string;
  /** What still works, after the times. */
  note?: string;
  /** When it starts and ends, as instants such as `2026-12-05T19:30:00Z`. Without them the block shows its sample content. */
  start?: string;
  end?: string;
  /**
   * The time zone of the first paint, before the viewer's own is known. Everyone then reads the
   * times in their own. Default UTC.
   */
  serverTimeZone?: string;
  /** The moment to count from in place of the clock, for a preview. It runs on from there. */
  now?: string;
  /** Called when someone asks for an email. Without it there is no button. */
  onSubscribe?: () => void;
  className?: string;
}

/** The time now, or running on from `from`, each time the minutes left change. */
function useNow(start: string, from: string | undefined) {
  const [now, setNow] = useState(() => (from ? Date.parse(from) : undefined));
  useEffect(() => {
    const offset = from ? Date.parse(from) - Date.now() : 0;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const current = Date.now() + offset;
      setNow(current);
      const left = timeLeft(start, current);
      if (left) timer = setTimeout(tick, left.next);
    };
    tick();
    return () => clearTimeout(timer);
  }, [start, from]);
  return now;
}

/** The viewer's time zone, once the page runs in their browser. */
function useTimeZone(first: string) {
  const [zone, setZone] = useState(first);
  useEffect(() => setZone(Intl.DateTimeFormat().resolvedOptions().timeZone), []);
  return zone;
}

/**
 * A notice before planned maintenance: when the app is read-only, in the viewer's own time, how
 * long until then and an email when it is done. Once it starts, the countdown makes way for "In
 * progress". On its own it shows sample content; give it `start` and `end` and it shows only what
 * you pass. It is as tall as the window, or as `--page-height` when you set it around the block.
 */
export function Maintenance01({ className, onSubscribe, ...props }: Maintenance01Props) {
  const sample = props.start === undefined || props.end === undefined;
  const {
    title = "Planned maintenance",
    product = "The app",
    note,
    start,
    end,
    serverTimeZone = "UTC",
    now: from,
  } = sample ? { ...lumen, ...props, start: lumen.start, end: lumen.end } : props;
  const startsAt = start ?? lumen.start;
  const now = useNow(startsAt, from);
  const zone = useTimeZone(serverTimeZone);
  const left = now === undefined ? undefined : timeLeft(startsAt, now);
  const started = now !== undefined && !left;
  const [subscribed, setSubscribed] = useState(false);
  return (
    <div
      data-slot="maintenance-01"
      className={`flex min-h-(--page-height,100svh) items-center justify-center bg-background p-4 text-foreground ${className ?? ""}`}
    >
      <EmptyState
        art={
          <Badge variant={started ? "warning" : "secondary"}>
            {started ? "In progress" : "Scheduled"}
          </Badge>
        }
        title={title}
        headingLevel={1}
        description={`${product} will be read-only on ${windowText(startsAt, end ?? lumen.end, zone)}.${note ? ` ${note}` : ""}`}
        className="max-w-96! px-0! [&_[data-slot=empty-state-art]]:mb-2 [&_[data-slot=empty-state-description]]:leading-6 [&_[data-slot=empty-state-title]]:text-lg"
      >
        {started ? null : <Countdown left={left} />}
        {onSubscribe || sample ? (
          <Button
            variant="outline"
            disabled={subscribed}
            onClick={() => {
              setSubscribed(true);
              onSubscribe?.();
            }}
          >
            {subscribed ? "We’ll email you" : "Email me when it’s done"}
          </Button>
        ) : null}
      </EmptyState>
    </div>
  );
}

const units = [
  { key: "days", one: "day", many: "days", tile: "days" },
  { key: "hours", one: "hour", many: "hours", tile: "hours" },
  { key: "minutes", one: "minute", many: "minutes", tile: "min" },
] as const;

/** The time left on three tiles. It never interrupts a screen reader, which reads it on focus. */
function Countdown({ left }: { left: ReturnType<typeof timeLeft> }) {
  const spoken = left
    ? `Starts in ${units
        .map(({ key, one, many }) => `${left[key]} ${left[key] === 1 ? one : many}`)
        .join(", ")}`
    : "Time until it starts";
  return (
    <div className="flex basis-full justify-center pb-1">
      <div
        role="timer"
        aria-live="off"
        aria-label={spoken}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: its text is read when it takes focus
        tabIndex={0}
        className="flex gap-2 rounded-card outline-none focus-visible:shadow-focus-ring"
      >
        {units.map(({ key, tile }) => (
          <Card key={key} aria-hidden="true" className="w-16.5 items-center gap-0! px-2! py-2!">
            <span className="h4 tabular-nums">{left ? left[key] : "–"}</span>
            <span className="text-muted-foreground text-xs">{tile}</span>
          </Card>
        ))}
      </div>
    </div>
  );
}
