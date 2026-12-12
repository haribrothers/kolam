"use client";

import { Combobox, type ComboboxProps } from ".";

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

export function ComboboxDemo(preview: Partial<ComboboxProps>) {
  return (
    <div className="flex max-w-sm flex-col gap-8">
      <div className="flex flex-col gap-2">
        <label htmlFor="combobox-demo-country" className="font-medium text-sm">
          Country
        </label>
        <Combobox
          id="combobox-demo-country"
          items={countries}
          placeholder="Search countries"
          emptyMessage={'No countries match "{query}"'}
          {...preview}
        />
      </div>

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
