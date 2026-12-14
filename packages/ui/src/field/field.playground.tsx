"use client";

import { type FieldDemoOptions, PlaygroundField } from "../../demo/field";
import { Input } from "../input";

/** One Field around an email Input, with exactly the Field options the docs preview sets. */
export function FieldPlayground({
  labelPlacement,
  required,
  description,
  error,
}: FieldDemoOptions) {
  return (
    <PlaygroundField
      label="Email"
      description="We never share it."
      error="Enter an email address like name@example.com."
      options={{ labelPlacement, required, description, error }}
    >
      <Input type="email" placeholder="you@company.com" required={required} />
    </PlaygroundField>
  );
}
