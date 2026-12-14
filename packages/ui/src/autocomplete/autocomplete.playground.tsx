"use client";

import { type FieldDemoOptions, PlaygroundField } from "../../demo/field";
import { GlobeIcon } from "../../demo/icons";
import { Autocomplete, type AutocompleteProps } from ".";

const places = ["Marina Beach, Chennai", "Marine Drive, Mumbai", "Kochi, Kerala", "Munnar, Kerala"];
const matching = (query: string) =>
  places.filter((place) => place.toLowerCase().includes(query.trim().toLowerCase()));

/** The default example's own values, which the playground starts from. */
export const defaults = { placeholder: "Search places" };

/** One Autocomplete in a Field, with exactly the Field options and props the docs preview sets. */
export function AutocompletePlayground({
  labelPlacement,
  required,
  description,
  error,
  ...props
}: FieldDemoOptions & Partial<AutocompleteProps>) {
  return (
    <PlaygroundField
      label="Meeting place"
      description="Not in the list? Type any address."
      error="Enter a meeting place"
      options={{ labelPlacement, required, description, error }}
    >
      <Autocomplete
        getSuggestions={matching}
        suggestionIcon={<GlobeIcon />}
        placeholder="Search places"
        required={required}
        {...props}
      />
    </PlaygroundField>
  );
}
