"use client";

import { type FieldDemoOptions, PlaygroundField } from "../../demo/field";
import { Combobox, type ComboboxProps } from ".";

const countries = ["Australia", "Canada", "India", "Japan", "Kenya", "Sri Lanka"].map((label) => ({
  value: label.toLowerCase(),
  label,
}));

/** The default example's own values, which the playground starts from. */
export const defaults = {
  placeholder: "Search countries",
  emptyMessage: 'No countries match "{query}"',
};

/** One Combobox in a Field, with exactly the Field options and props the docs preview sets. */
export function ComboboxPlayground({
  labelPlacement,
  required,
  description,
  error,
  ...props
}: FieldDemoOptions & Partial<ComboboxProps>) {
  return (
    <PlaygroundField
      label="Country"
      description="Where your company is registered."
      error="Pick a country"
      options={{ labelPlacement, required, description, error }}
    >
      <Combobox
        items={countries}
        placeholder="Search countries"
        emptyMessage={'No countries match "{query}"'}
        required={required}
        {...props}
      />
    </PlaygroundField>
  );
}
