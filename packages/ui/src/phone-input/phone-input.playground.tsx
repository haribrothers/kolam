"use client";

import { type FieldDemoOptions, PlaygroundField } from "../../demo/field";
import { PhoneInput, type PhoneInputProps } from ".";

/** One PhoneInput in a Field, with exactly the Field options and props the docs preview sets. */
export function PhoneInputPlayground({
  labelPlacement,
  required,
  description,
  error,
  ...props
}: FieldDemoOptions & Partial<PhoneInputProps>) {
  return (
    <PlaygroundField
      label="Mobile number"
      description="We text a code to sign in."
      error="Enter a full mobile number"
      options={{ labelPlacement, required, description, error }}
    >
      <PhoneInput defaultCountry="IN" defaultValue="+919876543210" required={required} {...props} />
    </PlaygroundField>
  );
}
