"use client";

import { useState } from "react";
import { type FieldDemoOptions, useLeftField } from "../../demo/field";
import { Field } from "../field";
import { PhoneInput, type PhoneInputProps } from ".";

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
export const caption = '<Field label="Mobile number">';

export function PhoneInputDemo({
  labelPlacement = "above",
  required = false,
  description = true,
  error = false,
  ...preview
}: FieldDemoOptions & Partial<Omit<PhoneInputProps, "error">>) {
  const [phone, setPhone] = useState("+919876543210");
  // With an error, the field shows it as it would once the person has left it.
  const ref = useLeftField<HTMLDivElement>(error);
  return (
    <div ref={ref} className="flex max-w-xs flex-col gap-6">
      <Field
        label="Mobile number"
        labelPlacement={labelPlacement}
        required={required}
        description={
          description ? (
            <>
              Stored as <span className="font-mono">{phone || "—"}</span>
            </>
          ) : undefined
        }
        error={error ? "Enter a full mobile number" : undefined}
      >
        <PhoneInput defaultCountry="IN" value={phone} onValueChange={setPhone} {...preview} />
      </Field>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="demo-phone-fixed" className="font-medium text-sm">
          Indian mobile number
        </label>
        <PhoneInput id="demo-phone-fixed" countries={["IN"]} size="sm" />
      </div>
    </div>
  );
}
