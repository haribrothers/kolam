"use client";

import { useState } from "react";
import { type FieldDemoOptions, useLeftField } from "../../demo/field";
import { Field } from "../field";
import { NumberField, type NumberFieldProps } from ".";

/** The Field options the docs preview tunes on this example, beside the control's own props. */
export const controls = [
  {
    prop: "labelPlacement",
    label: "Label",
    control: "select",
    default: "above",
    options: [
      { value: "above", label: "Above" },
      { value: "floating", label: "Floating" },
      { value: "side", label: "Side" },
    ],
  },
  { prop: "required", label: "Required", control: "toggle", default: false },
  {
    prop: "description",
    label: "Description",
    control: "toggle",
    default: true,
    written: 'description="…"',
  },
  { prop: "error", label: "Error", control: "toggle", default: false, written: 'error="…"' },
] as const;

/** The example's root element, as the preview's caption writes it. */
export const caption = '<Field label="Seats">';

export function NumberFieldDemo({
  labelPlacement = "above",
  required = false,
  description = true,
  error = false,
  ...preview
}: FieldDemoOptions & Partial<NumberFieldProps>) {
  const [seats, setSeats] = useState<number | null>(140);
  // With an error, the field shows it as it would once the person has left it.
  const ref = useLeftField<HTMLDivElement>(error);
  return (
    <div ref={ref} className="flex max-w-xs flex-col gap-6">
      <Field
        label="Seats"
        labelPlacement={labelPlacement}
        required={required}
        description={description ? "One for each person on your team." : undefined}
        error={error ? "Up to 500 seats" : undefined}
      >
        <NumberField defaultValue={4} min={1} max={500} {...preview} />
      </Field>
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
