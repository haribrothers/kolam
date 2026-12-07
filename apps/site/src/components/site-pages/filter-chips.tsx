"use client";

import { ToggleGroup, ToggleGroupItem } from "@internal/ui/components/toggle-group";

/** A filter chip: a pill, filled while it is the chosen one. */
const chipClass =
  "border border-border bg-surface px-3 font-normal aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary-hover";

export interface FilterChipsProps<Id extends string> {
  /** What the chips filter by, for screen readers: "Area", "Category". */
  label: string;
  chips: readonly { id: Id; label: string }[];
  value: Id;
  onChange: (value: Id) => void;
}

/** A row of filter chips where exactly one is chosen. With a single chip there is nothing to pick. */
export function FilterChips<Id extends string>({
  label,
  chips,
  value,
  onChange,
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
      className="flex-wrap gap-2 border-0 bg-transparent p-0 [&>*]:rounded-full"
    >
      {chips.map((chip) => (
        <ToggleGroupItem key={chip.id} value={chip.id} className={chipClass}>
          {chip.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
