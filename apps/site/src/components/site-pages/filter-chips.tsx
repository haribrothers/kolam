"use client";

import { ToggleGroup, ToggleGroupItem } from "@internal/ui/components/toggle-group";

/** A filter chip: a pill, filled while it is the chosen one. */
const chipClass =
  "border border-border bg-surface px-3 font-normal aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary-hover";

export interface FilterChipsProps<Id extends string> {
  /** What the chips filter by, for screen readers: "Area", "Category". */
  label: string;
  /** Each chip's id and label, and how many things it picks when that is worth showing. */
  chips: readonly { id: Id; label: string; count?: number; dimmed?: boolean }[];
  value: Id;
  onChange: (value: Id) => void;
  /** Keeps the chips on one line, scrolling sideways, instead of wrapping. */
  nowrap?: boolean;
}

/** A row of filter chips where exactly one is chosen. With a single chip there is nothing to pick. */
export function FilterChips<Id extends string>({
  label,
  chips,
  value,
  onChange,
  nowrap,
}: FilterChipsProps<Id>) {
  if (chips.length < 2) return null;
  const fallback = chips[0]?.id;
  return (
    <ToggleGroup
      type="single"
      required
      aria-label={label}
      size="sm"
      value={value}
      onValueChange={(next) => {
        const chosen = chips.find((chip) => chip.id === next)?.id ?? fallback;
        if (chosen !== undefined) onChange(chosen);
      }}
      className={`gap-2 border-0 bg-transparent p-0 [&>*]:rounded-full ${
        nowrap ? "flex-nowrap [&>*]:shrink-0" : "flex-wrap"
      }`}
    >
      {chips.map((chip) => (
        <ToggleGroupItem
          key={chip.id}
          value={chip.id}
          data-dimmed={chip.dimmed ? "" : undefined}
          className={`${chipClass} data-dimmed:not-aria-pressed:text-muted-foreground`}
        >
          {chip.label}
          {chip.count === undefined ? null : (
            <span className="ms-1.5 text-xs tabular-nums opacity-70">{chip.count}</span>
          )}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
