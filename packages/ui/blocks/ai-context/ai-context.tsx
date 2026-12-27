"use client";

import type { ReactNode } from "react";
import { Icon } from "../../src/icon";
import { Meter } from "../../src/meter";
import { Popover, PopoverContent, PopoverTrigger } from "../../src/popover";
import { Progress } from "../../src/progress";
import { type ContextPart, contextSample } from "./sample-data";

export type { ContextPart } from "./sample-data";

export interface AiContextProps {
  /** Tokens in the conversation so far. */
  used?: number;
  /** Tokens the model can hold. */
  total?: number;
  /** What the used tokens are made of, such as messages, files and tool results. */
  breakdown?: ContextPart[];
  /** A line under the split, such as what happens when it fills up. */
  note?: ReactNode;
  /** Names the ring from the share used, 0 to 100. Default "62% of context used". */
  label?: (share: number) => string;
  className?: string;
}

/** "124k", "1.2M", "900". */
export function tokenCount(tokens: number): string {
  if (tokens >= 1_000_000) return `${Number((tokens / 1_000_000).toFixed(1))}M`;
  if (tokens >= 1000) return `${Math.round(tokens / 1000)}k`;
  return `${tokens}`;
}

/** From here the ring and bar turn to the warning colour, as the meter's "Nearly full" does. */
const HIGH = 0.8;

/**
 * How full the conversation is: a ring with the share used, which opens the context window's
 * numbers, a bar, what fills it and a note.
 */
export function AiContext({
  used = contextSample.used,
  total = contextSample.total,
  breakdown = contextSample.breakdown,
  note = contextSample.note,
  label = (share) => `${share}% of context used`,
  className,
}: AiContextProps) {
  const share = total > 0 ? Math.min(100, Math.round((used / total) * 100)) : 0;
  const tone =
    share >= 100
      ? "[&_circle:last-child]:stroke-danger"
      : share >= HIGH * 100
        ? "[&_circle:last-child]:stroke-warning"
        : "[&_circle:last-child]:stroke-success";
  return (
    <Popover side="top" align="end">
      <PopoverTrigger
        variant="ghost"
        size="sm"
        aria-label={label(share)}
        data-slot="ai-context"
        className={`h-7 gap-1.5 px-1.5 font-normal text-muted-foreground text-xs tabular-nums hover:text-foreground ${className ?? ""}`}
      >
        <Progress
          variant="circular"
          size="sm"
          value={share}
          aria-hidden="true"
          className={`[&_svg]:size-4 ${tone}`}
        />
        <span aria-hidden="true">{share}%</span>
      </PopoverTrigger>
      <PopoverContent aria-label="Context window" className="flex w-72 flex-col gap-3">
        <Meter
          value={used}
          max={total}
          high={total * HIGH}
          label="Context window"
          valueText={`${tokenCount(used)} of ${tokenCount(total)} tokens`}
          levelText={{ high: "Nearly full", full: "Full" }}
          className="[&_[data-slot=meter-message]]:hidden"
        />
        {breakdown.length > 0 ? (
          <dl className="flex flex-col gap-1.5 text-sm">
            {breakdown.map((part) => (
              <div key={part.label} className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">{part.label}</dt>
                <dd className="text-foreground tabular-nums">{tokenCount(part.tokens)}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        {note ? (
          <p className="flex items-start gap-2 border-border border-t pt-3 text-warning-text text-xs leading-relaxed">
            <Icon name="alert-triangle" size="sm" className="mt-px shrink-0" />
            <span>{note}</span>
          </p>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}
