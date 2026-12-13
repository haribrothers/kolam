import { describe, expect, it } from "vitest";
import { blockLibraries, galleryBlock } from "../../scripts/gallery-data.ts";
import {
  addCommand,
  type GalleryBlock,
  galleryChips,
  galleryGroups,
  matchesFilter,
  shownGroups,
  usesLine,
} from "./gallery.ts";
import { tableExampleNames, tablesGallery } from "./tables-gallery.ts";

const block = (name: string, title = name, summary = `${name} summary.`): GalleryBlock => ({
  name,
  title,
  summary,
  uses: ["data-table"],
  packages: ["@tanstack/react-table"],
  libraries: [],
  features: [],
  files: [{ path: `${name}.tsx`, code: "" }],
});

const blocks = tableExampleNames.map((name) => block(name));
const groups = galleryGroups(tablesGallery, blocks);

describe("US-DATA-26 Browse table examples on the Tables gallery", () => {
  it("lists 16 examples in seven groups, in the spec's order", () => {
    expect(groups.map((group) => group.title)).toEqual([
      "Basics",
      "Filtering",
      "Selection & actions",
      "Columns",
      "Rows",
      "Editing",
      "States & scale",
    ]);
    expect(tableExampleNames).toEqual([
      "table-basic",
      "table-sorting",
      "table-search",
      "table-facets",
      "table-row-selection",
      "table-row-actions",
      "table-export-csv",
      "table-column-visibility",
      "table-pinned-columns",
      "table-expandable-rows",
      "table-sub-rows",
      "table-grouping",
      "table-inline-editing",
      "table-states",
      "table-cards-on-phones",
      "table-virtual-rows",
    ]);
  });

  it("marks the five examples built in D-206 as new", () => {
    const fresh = groups.flatMap((group) => group.examples).filter((example) => example.isNew);
    expect(fresh.map((example) => example.name)).toEqual([
      "table-pinned-columns",
      "table-expandable-rows",
      "table-sub-rows",
      "table-grouping",
      "table-inline-editing",
    ]);
  });

  it("has the chips All 16, New 5 and one per group with its count", () => {
    expect(galleryChips(groups).map((chip) => `${chip.label} ${chip.count}`)).toEqual([
      "All 16",
      "New 5",
      "Basics 2",
      "Filtering 2",
      "Selection & actions 3",
      "Columns 2",
      "Rows 3",
      "Editing 1",
      "States & scale 3",
    ]);
  });

  it("shows only a chip's group, or only the new examples", () => {
    expect(shownGroups(groups, "rows", "").map((group) => group.id)).toEqual(["rows"]);
    const fresh = shownGroups(groups, "new", "");
    expect(fresh.map((group) => group.id)).toEqual(["columns", "rows", "editing"]);
    expect(fresh.flatMap((group) => group.examples)).toHaveLength(5);
  });

  it("narrows by title and description, and drops groups left empty", () => {
    const named = galleryGroups(tablesGallery, [
      ...blocks.filter((entry) => entry.name !== "table-grouping"),
      block("table-grouping", "Grouping", "Group rows by a column with totals."),
    ]);
    expect(matchesFilter({ title: "Grouping", label: "Grouping", summary: "" }, "GROUP")).toBe(
      true,
    );
    const shown = shownGroups(named, "all", "totals");
    expect(shown.flatMap((group) => group.examples.map((example) => example.name))).toEqual([
      "table-grouping",
    ]);
    expect(shownGroups(named, "all", "nothing like this")).toEqual([]);
  });

  it("fails loudly when the registry has no block for an example", () => {
    expect(() => galleryGroups(tablesGallery, blocks.slice(1))).toThrow(/table-basic/);
  });

  it("names the add command and the items and packages an example brings", () => {
    expect(addCommand("table-pinned-columns")).toBe("npx kolamui add table-pinned-columns");
    expect(
      usesLine({
        uses: ["data-table", "avatar"],
        libraries: [
          {
            name: "TanStack Table",
            url: "https://tanstack.com/table",
            licence: "MIT",
            version: "8",
            packages: ["@tanstack/react-table"],
          },
          {
            name: "TanStack Virtual",
            url: "https://tanstack.com/virtual",
            licence: "MIT",
            version: "3",
            packages: ["@tanstack/react-virtual"],
          },
        ],
      }),
    ).toBe("Uses data-table, avatar · adds @tanstack/react-table, @tanstack/react-virtual");
  });

  it("counts every item an example uses for the libraries it is built on (D-207)", () => {
    const items = new Map([
      ["table-basic", { packages: ["@tanstack/react-table"], uses: ["data-table", "avatar"] }],
      [
        "data-table",
        {
          packages: ["@tanstack/react-table", "@tanstack/react-virtual", "tailwind-variants"],
          uses: ["table"],
        },
      ],
      ["avatar", { packages: ["@base-ui/react", "@kolamui/icons"], uses: [] }],
      ["table", { packages: ["tailwind-variants"] }],
    ]);
    const majors = { "@tanstack/react-table": "8", "@tanstack/react-virtual": "3" };
    expect(blockLibraries("table-basic", items, majors)).toEqual([
      {
        name: "TanStack Table",
        url: "https://tanstack.com/table",
        licence: "MIT",
        version: "8",
        packages: ["@tanstack/react-table"],
      },
      {
        name: "TanStack Virtual",
        url: "https://tanstack.com/virtual",
        licence: "MIT",
        version: "3",
        packages: ["@tanstack/react-virtual"],
      },
    ]);
  });
});

describe("US-DATA-31 gallery code is the installed code", () => {
  it("records a block with a gallery page, its own file first, and skips other items", () => {
    const recorded = galleryBlock({
      name: "table-basic",
      kind: "block",
      title: "Basic table",
      summary: "Columns and pages.",
      uses: ["data-table"],
      packages: ["@tanstack/react-table"],
      files: [
        { path: "data.ts", content: "export const customers = [];" },
        {
          path: "table-basic.tsx",
          content: 'import { DataTable } from "@/components/ui/data-table";',
        },
      ],
      meta: { preview: "/data/tables#table-basic", features: ["pageSize: 5"] },
    });
    expect(recorded?.files.map((file) => file.path)).toEqual(["table-basic.tsx", "data.ts"]);
    expect(recorded?.features).toEqual(["pageSize: 5"]);
    expect(galleryBlock({ name: "data-table-01", kind: "block", title: "Customers" })).toBe(
      undefined,
    );
    expect(
      galleryBlock({ name: "button", kind: "component", title: "Button", meta: { preview: "/x" } }),
    ).toBe(undefined);
  });
});
