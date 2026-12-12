"use client";

import { type FieldDemoOptions, PlaygroundField } from "../../demo/field";
import { Textarea, type TextareaProps } from ".";

/** One Textarea in a Field, with exactly the Field options and props the docs preview sets. */
export function TextareaPlayground({
  labelPlacement,
  required,
  description,
  error,
  ...props
}: FieldDemoOptions & Partial<TextareaProps>) {
  return (
    <PlaygroundField
      label="Message"
      description="Press Cmd or Ctrl + Enter to send."
      error="Write at least 20 characters"
      options={{ labelPlacement, required, description, error }}
    >
      <Textarea required={required} {...props} />
    </PlaygroundField>
  );
}
