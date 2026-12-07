"use client";

import { Label } from "../label";
import { Combobox } from ".";

const airports = [
  { value: "blr", label: "Bengaluru (BLR)" },
  { value: "maa", label: "Chennai (MAA)" },
  { value: "del", label: "Delhi (DEL)" },
  { value: "lhr", label: "London Heathrow (LHR)" },
  { value: "bom", label: "Mumbai (BOM)" },
  { value: "jfk", label: "New York (JFK)" },
  { value: "sin", label: "Singapore (SIN)" },
];

export function ComboboxCustomFilterDemo() {
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-2">
      <Label htmlFor="combobox-filter-airport">Flying from</Label>
      {/* Matches the start of the city or the airport code, so "lo" finds London but not Bengaluru. */}
      <Combobox
        id="combobox-filter-airport"
        items={airports}
        filter={(item, query) =>
          item.label
            .toLowerCase()
            .split(/[\s(]+/)
            .some((word) => word.startsWith(query.toLowerCase()))
        }
        placeholder="City or airport code"
        emptyMessage={'No airports start with "{query}"'}
        aria-describedby="combobox-filter-hint"
      />
      <p id="combobox-filter-hint" className="text-muted-foreground text-xs">
        Type a city, or a code such as MAA.
      </p>
    </div>
  );
}
