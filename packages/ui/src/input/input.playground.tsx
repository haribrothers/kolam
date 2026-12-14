"use client";

import { type FieldDemoOptions, PlaygroundField } from "../../demo/field";
import { Input, type InputProps } from ".";

/** One Input in a Field, with exactly the Field options and props the docs preview sets. */
export function InputPlayground({
  labelPlacement,
  required,
  description,
  error,
  ...props
}: FieldDemoOptions & Partial<InputProps>) {
  return (
    <PlaygroundField
      label="Email"
      description="We never share it."
      error="Enter an email address like name@example.com."
      options={{ labelPlacement, required, description, error }}
    >
      <Input type="email" placeholder="you@company.com" required={required} {...props} />
    </PlaygroundField>
  );
}
