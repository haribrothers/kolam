"use client";

import { type FieldDemoOptions, PlaygroundField } from "../../demo/field";
import { InputGroup, type InputGroupProps } from ".";

/** One InputGroup in a Field, with exactly the Field options and props the docs preview sets. */
export function InputGroupPlayground({
  labelPlacement,
  required,
  description,
  error,
  ...props
}: FieldDemoOptions & Partial<InputGroupProps>) {
  return (
    <PlaygroundField
      label="Website"
      description="Where people find you."
      error="Use letters, numbers and dashes only"
      options={{ labelPlacement, required, description, error }}
    >
      <InputGroup start="https://" end=".dev" defaultValue="acme" required={required} {...props} />
    </PlaygroundField>
  );
}
