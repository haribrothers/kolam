"use client";

import { type FieldDemoOptions, useLeftField } from "../../demo/field";
import { GlobeIcon } from "../../demo/icons";
import { Field } from "../field";
import { Autocomplete, type AutocompleteProps } from ".";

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
export const caption = '<Field label="Meeting place">';

const places = [
  "Marina Beach, Chennai",
  "Marine Drive, Mumbai",
  "Margao, Goa",
  "Kochi, Kerala",
  "Kodaikanal, Tamil Nadu",
  "Kovalam, Kerala",
  "Mysuru, Karnataka",
  "Munnar, Kerala",
];

const matching = (query: string) =>
  query.trim()
    ? places.filter((place) => place.toLowerCase().includes(query.trim().toLowerCase()))
    : [];

/** Answers after a short wait, as a search service would. */
const searchPlaces = (query: string) =>
  new Promise<string[]>((resolve) => {
    setTimeout(() => resolve(matching(query)), 600);
  });

export function AutocompleteDemo({
  labelPlacement = "above",
  required = false,
  description = true,
  error = false,
  ...preview
}: FieldDemoOptions & Partial<AutocompleteProps>) {
  // With an error, the field shows it as it would once the person has left it.
  const ref = useLeftField<HTMLDivElement>(error);
  return (
    <div ref={ref} className="flex max-w-sm flex-col gap-8">
      <Field
        label="Meeting place"
        labelPlacement={labelPlacement}
        required={required}
        description={description ? "Not in the list? Type any address." : undefined}
        error={error ? "Enter a meeting place" : undefined}
      >
        <Autocomplete
          getSuggestions={matching}
          suggestionIcon={<GlobeIcon />}
          placeholder="Search places"
          {...preview}
        />
      </Field>

      <div className="flex flex-col gap-2">
        <label htmlFor="autocomplete-demo-async" className="font-medium text-sm">
          Destination
        </label>
        <Autocomplete
          id="autocomplete-demo-async"
          getSuggestions={searchPlaces}
          suggestionIcon={<GlobeIcon />}
          placeholder="Search places"
        />
      </div>
    </div>
  );
}
