"use client";

import { type FieldDemoOptions, useLeftField } from "../../demo/field";
import { Field } from "../field";
import { Combobox, type ComboboxProps } from ".";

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
export const caption = '<Field label="Country">';

const countries = [
  "Australia",
  "Brazil",
  "British Indian Ocean",
  "Canada",
  "France",
  "Germany",
  "Iceland",
  "India",
  "Indonesia",
  "Ireland",
  "Japan",
  "Kenya",
  "Sri Lanka",
  "United Kingdom",
  "United States",
].map((label) => ({ value: label.toLowerCase().replaceAll(" ", "-"), label }));

const frameworks = ["React", "Tailwind", "Vue", "Svelte", "Solid", "Angular"].map((label) => ({
  value: label.toLowerCase(),
  label,
}));

const labels = ["bug", "docs", "feature", "question"].map((label) => ({ value: label, label }));

export function ComboboxDemo({
  labelPlacement = "above",
  required = false,
  description = true,
  error = false,
  ...preview
}: FieldDemoOptions & Partial<ComboboxProps>) {
  // With an error, the field shows it as it would once the person has left it.
  const ref = useLeftField<HTMLDivElement>(error);
  return (
    <div ref={ref} className="flex max-w-sm flex-col gap-8">
      <Field
        label="Country"
        labelPlacement={labelPlacement}
        required={required}
        description={description ? "Where your company is registered." : undefined}
        error={error ? "Pick a country" : undefined}
      >
        <Combobox
          items={countries}
          placeholder="Search countries"
          emptyMessage={'No countries match "{query}"'}
          {...preview}
        />
      </Field>

      <div className="flex flex-col gap-2">
        <label htmlFor="combobox-demo-frameworks" className="font-medium text-sm">
          Frameworks
        </label>
        <Combobox
          id="combobox-demo-frameworks"
          items={frameworks}
          multiple
          defaultValue={["react", "tailwind"]}
          placeholder="Add…"
          emptyMessage={'No frameworks match "{query}"'}
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="combobox-demo-labels" className="font-medium text-sm">
          Labels
        </label>
        <Combobox
          id="combobox-demo-labels"
          items={labels}
          multiple
          creatable
          placeholder="Add a label"
        />
      </div>
    </div>
  );
}
