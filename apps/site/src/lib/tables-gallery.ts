import type { GalleryPlan } from "./gallery.ts";

/** The Tables gallery (`/data/tables`): 16 data table examples in seven groups. */
export const tablesGallery = {
  groups: [
    {
      id: "basics",
      title: "Basics",
      description: "Sorting and pages, the base the other examples build on.",
      examples: [
        { name: "table-basic", label: "Basic" },
        { name: "table-sorting", label: "Sort by several columns" },
      ],
    },
    {
      id: "filtering",
      title: "Filtering",
      description: "Narrow the rows by text or by the values in a column.",
      examples: [
        { name: "table-search", label: "Text filter" },
        { name: "table-facets", label: "Facet filters" },
      ],
    },
    {
      id: "selection",
      title: "Selection & actions",
      description: "Act on one row or many.",
      examples: [
        { name: "table-row-selection", label: "Row selection" },
        { name: "table-row-actions", label: "Row actions menu" },
        { name: "table-export-csv", label: "CSV export" },
      ],
    },
    {
      id: "columns",
      title: "Columns",
      description: "Choose, order and pin columns.",
      examples: [
        { name: "table-column-visibility", label: "Show and hide columns" },
        { name: "table-pinned-columns", label: "Pinned columns", isNew: true },
      ],
    },
    {
      id: "rows",
      title: "Rows",
      description: "Show more under a row, nest rows, or group them.",
      examples: [
        { name: "table-expandable-rows", label: "Expandable rows", isNew: true },
        { name: "table-sub-rows", label: "Sub-rows", isNew: true },
        { name: "table-grouping", label: "Grouping", isNew: true },
      ],
    },
    {
      id: "editing",
      title: "Editing",
      description: "Change values where they are.",
      examples: [{ name: "table-inline-editing", label: "Inline editing", isNew: true }],
    },
    {
      id: "states",
      title: "States & scale",
      description: "Loading, failure and no rows, phones, and tables too long to render at once.",
      examples: [
        { name: "table-states", label: "Loading, error, empty" },
        { name: "table-cards-on-phones", label: "Cards on phones" },
        { name: "table-virtual-rows", label: "10,000 rows" },
      ],
    },
  ],
} as const satisfies GalleryPlan;

/** Every table example's name, in the gallery's order. */
export const tableExampleNames = tablesGallery.groups.flatMap((group) =>
  group.examples.map((example) => example.name),
);
