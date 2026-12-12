"use client";

import { GlobeIcon } from "../../demo/icons";
import { Autocomplete, type AutocompleteProps } from ".";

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

export function AutocompleteDemo(preview: Partial<AutocompleteProps>) {
  return (
    <div className="flex max-w-sm flex-col gap-8">
      <div className="flex flex-col gap-2">
        <label htmlFor="autocomplete-demo-place" className="font-medium text-sm">
          Meeting place
        </label>
        <Autocomplete
          id="autocomplete-demo-place"
          getSuggestions={matching}
          suggestionIcon={<GlobeIcon />}
          placeholder="Search places"
          {...preview}
        />
        <p className="caption text-muted-foreground">Not in the list? Type any address.</p>
      </div>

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
