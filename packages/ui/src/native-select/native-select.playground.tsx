"use client";

import { type FieldDemoOptions, PlaygroundField } from "../../demo/field";
import { Button } from "../button";
import { NativeSelect, type NativeSelectProps } from ".";

const countries = [
  ["au", "Australia"],
  ["ca", "Canada"],
  ["in", "India"],
  ["jp", "Japan"],
] as const;

/** The default example's own values, which the playground starts from. */
export const defaults = { errorMessage: "Pick a country" };

/**
 * One NativeSelect in a Field, with exactly the Field options and props the docs preview sets,
 * in the default example's plain GET form so submitting it empty shows the error message.
 */
export function NativeSelectPlayground({
  labelPlacement,
  required,
  description,
  error,
  ...props
}: FieldDemoOptions & Partial<NativeSelectProps>) {
  return (
    <form method="get" className="flex w-full max-w-sm flex-col gap-3">
      <PlaygroundField
        label="Country"
        description="Where we send your invoices."
        error="Pick a country"
        options={{ labelPlacement, required, description, error }}
      >
        <NativeSelect
          name="country"
          defaultValue=""
          errorMessage="Pick a country"
          required={required}
          {...props}
        >
          <option value="" disabled>
            Choose a country
          </option>
          {countries.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </NativeSelect>
      </PlaygroundField>
      <div>
        <Button type="submit">Save</Button>
      </div>
    </form>
  );
}
