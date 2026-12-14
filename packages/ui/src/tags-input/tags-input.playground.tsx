"use client";

import { type FieldDemoOptions, PlaygroundField } from "../../demo/field";
import { TagsInput, type TagsInputProps } from ".";

/** One TagsInput in a Field, with exactly the Field options and props the docs preview sets. */
export function TagsInputPlayground({
  labelPlacement,
  required,
  description,
  error,
  ...props
}: FieldDemoOptions & Partial<TagsInputProps>) {
  return (
    <PlaygroundField
      label="Topics"
      description="Press Enter or type a comma to add a topic."
      error="Add at least three topics"
      options={{ labelPlacement, required, description, error }}
    >
      <TagsInput
        defaultValue={["react", "tailwind"]}
        suggestions={["motion", "design systems", "accessibility", "typescript"]}
        {...props}
      />
    </PlaygroundField>
  );
}
