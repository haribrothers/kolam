"use client";

import { useState } from "react";
import { NumberField, type NumberFieldProps } from ".";

export function NumberFieldDemo(preview: Partial<NumberFieldProps>) {
  const [seats, setSeats] = useState<number | null>(140);
  return (
    <div className="flex max-w-xs flex-col gap-6">
      <NumberField label="Seats" defaultValue={4} min={1} max={500} {...preview} />
      <NumberField label="Amount" defaultValue={1200} step={100} min={0} />
      <NumberField label="Width" defaultValue={24} unit="px" min={0} />
      <NumberField label="Opacity" defaultValue={80} min={0} max={100} unit="%" scrub />
      <NumberField
        label="Team size"
        value={seats ?? undefined}
        onValueChange={setSeats}
        min={1}
        error={seats !== null && seats > 100 ? "Up to 100 seats" : undefined}
      />
      <NumberField label="Quantity" defaultValue={1} size="sm" disabled />
    </div>
  );
}
