"use client";

import { type FieldDemoOptions, PlaygroundField } from "../../demo/field";
import { NumberField, type NumberFieldProps } from ".";

/** The default example's own values, which the playground starts from. */
export const defaults = { min: 1, max: 500 };

/** One NumberField in a Field, with exactly the Field options and props the docs preview sets. */
export function NumberFieldPlayground({
  labelPlacement,
  required,
  description,
  error,
  ...props
}: FieldDemoOptions & Partial<NumberFieldProps>) {
  return (
    <PlaygroundField
      label="Seats"
      description="One for each person on your team."
      error="Up to 500 seats"
      options={{ labelPlacement, required, description, error }}
      className="max-w-xs"
    >
      <NumberField defaultValue={4} min={1} max={500} required={required} {...props} />
    </PlaygroundField>
  );
}
