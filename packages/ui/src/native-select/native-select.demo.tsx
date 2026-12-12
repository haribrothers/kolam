"use client";

import { type FieldDemoOptions, useLeftField } from "../../demo/field";
import { Button } from "../button";
import { Field } from "../field";
import { NativeSelect, type NativeSelectProps } from ".";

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
export const caption = '<Field label="Country">';

const countries = [
  ["au", "Australia"],
  ["br", "Brazil"],
  ["ca", "Canada"],
  ["de", "Germany"],
  ["in", "India"],
  ["id", "Indonesia"],
  ["ie", "Ireland"],
  ["jp", "Japan"],
  ["ke", "Kenya"],
  ["lk", "Sri Lanka"],
  ["gb", "United Kingdom"],
  ["us", "United States"],
] as const;

const countryOptions = countries.map(([value, label]) => (
  <option key={value} value={value}>
    {label}
  </option>
));

// The form submits with a plain GET, so it works before (or without) JavaScript.
export function NativeSelectDemo({
  labelPlacement = "above",
  required = false,
  description = true,
  error = false,
  ...preview
}: FieldDemoOptions & Partial<NativeSelectProps>) {
  // With an error, the field shows it as it would once the person has left it.
  const ref = useLeftField<HTMLDivElement>(error);
  return (
    <div ref={ref} className="flex max-w-sm flex-col gap-8">
      <form method="get" className="flex flex-col gap-3">
        <Field
          label="Country"
          labelPlacement={labelPlacement}
          required={required}
          description={description ? "Where we send your invoices." : undefined}
          error={error ? "Pick a country" : undefined}
        >
          <NativeSelect
            name="country"
            required={required}
            defaultValue=""
            errorMessage="Pick a country"
            {...preview}
          >
            <option value="" disabled>
              Choose a country
            </option>
            {countryOptions}
          </NativeSelect>
        </Field>
        <div>
          <Button type="submit">Save</Button>
        </div>
      </form>

      <div className="flex flex-col gap-3">
        <NativeSelect size="sm" aria-label="Small" defaultValue="in">
          {countryOptions}
        </NativeSelect>
        <NativeSelect size="md" aria-label="Medium" defaultValue="in">
          {countryOptions}
        </NativeSelect>
        <NativeSelect size="lg" aria-label="Large" defaultValue="in">
          {countryOptions}
        </NativeSelect>
        <NativeSelect aria-label="Disabled" defaultValue="in" disabled>
          {countryOptions}
        </NativeSelect>
      </div>
    </div>
  );
}
