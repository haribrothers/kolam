"use client";

import { type FieldDemoOptions, PlaygroundField } from "../../demo/field";
import { Select, SelectItem, type SelectProps } from ".";

/** The default example's own values, which the playground starts from. */
export const defaults = { placeholder: "Choose a plan" };

/** One Select in a Field, with exactly the Field options and props the docs preview sets. */
export function SelectPlayground({
  labelPlacement,
  required,
  description,
  error,
  ...props
}: FieldDemoOptions & Partial<SelectProps>) {
  return (
    <PlaygroundField
      label="Plan"
      description="You can change it at any time."
      error="Pick a plan"
      options={{ labelPlacement, required, description, error }}
    >
      <Select placeholder="Choose a plan" required={required} {...props}>
        <SelectItem value="free">Free</SelectItem>
        <SelectItem value="pro">Pro</SelectItem>
        <SelectItem value="team">Team</SelectItem>
      </Select>
    </PlaygroundField>
  );
}
