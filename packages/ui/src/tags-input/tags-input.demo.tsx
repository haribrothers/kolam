"use client";

import { type FieldDemoOptions, useLeftField } from "../../demo/field";
import { Field } from "../field";
import { TagsInput, type TagsInputProps } from ".";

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
export const caption = '<Field label="Topics">';

export function TagsInputDemo({
  labelPlacement = "above",
  required = false,
  description = true,
  error = false,
  ...preview
}: FieldDemoOptions & Partial<TagsInputProps>) {
  // With an error, the field shows it as it would once the person has left it.
  const ref = useLeftField<HTMLDivElement>(error);
  return (
    <div ref={ref} className="flex max-w-sm flex-col gap-8">
      <Field
        label="Topics"
        labelPlacement={labelPlacement}
        required={required}
        description={description ? "Press Enter or type a comma to add a topic." : undefined}
        error={error ? "Add at least three topics" : undefined}
      >
        <TagsInput
          defaultValue={["react", "tailwind"]}
          suggestions={["motion", "design systems", "accessibility", "typescript"]}
          {...preview}
        />
      </Field>

      <div className="flex flex-col gap-2">
        <label htmlFor="tags-input-demo-labels" className="font-medium text-sm">
          Labels
        </label>
        <TagsInput
          id="tags-input-demo-labels"
          max={3}
          defaultValue={["ui", "docs"]}
          validate={(tag) => (/^[a-z-]+$/.test(tag) ? null : "Use lowercase letters and dashes")}
        />
      </div>

      <TagsInput aria-label="Small" size="sm" defaultValue={["sm"]} />
    </div>
  );
}
