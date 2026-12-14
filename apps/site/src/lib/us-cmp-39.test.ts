import { fileURLToPath } from "node:url";
import { type ComponentDoc, readComponentDocs } from "@internal/registry-build/component-docs";
import coverage from "@internal/ui/shadcn-coverage.json";
import { beforeAll, describe, expect, it } from "vitest";
import { type CoverageEntry, coverageLead, coverageRows, onlyInKolam } from "./components/coverage";
import {
  countLabel,
  filterEntries,
  type IndexEntry,
  indexEntries,
  matchesQuery,
  visibleChips,
} from "./components/index-model";
import { type ComponentPageData, componentPagesFor, isNewItem } from "./components/page-data";
import { parsePreviewSettings, previewUrl } from "./components/preview-settings";
import type { RegistryItem } from "./registry-items";

const uiSrc = fileURLToPath(new URL("../../../../packages/ui/src", import.meta.url));
const today = new Date("2026-12-06T00:00:00Z");

let docs: (ComponentDoc & { installNote: string; prompt: string })[];
/** The index cards of a staging build, where every component is in the registry. */
let staging: IndexEntry[];

const indexItem = (
  name: string,
  status: RegistryItem["status"],
  meta?: Record<string, unknown>,
): Pick<RegistryItem, "name" | "kind" | "status" | "meta"> => ({
  name,
  kind: "component",
  status,
  ...(meta ? { meta } : {}),
});

beforeAll(async () => {
  docs = (await readComponentDocs(uiSrc)).map((doc) => ({ ...doc, installNote: "", prompt: "" }));
  const index = docs.map((doc) => indexItem(doc.name, "internal"));
  staging = indexEntries(componentPagesFor(docs, index, today));
}, 120_000);

const doc = (name: string) => {
  const found = docs.find((candidate) => candidate.name === name);
  if (!found) throw new Error(`no component ${name}`);
  return found;
};

describe("US-CMP-39 Browse and filter the component index", () => {
  it("counts the items with an index category in the registry the build serves: 86 on staging", () => {
    expect(staging).toHaveLength(86);
    expect(countLabel(staging.length)).toBe("86 components");
    expect(countLabel(1)).toBe("1 component");
  });

  it("shows only the overlays when Overlays is picked, and the count follows", () => {
    const overlays = filterEntries(staging, { category: "overlays", query: "" });
    expect(overlays.map((entry) => entry.title)).toEqual([
      "Alert dialog",
      "Context menu",
      "Dialog",
      "Drawer",
      "Dropdown menu",
      "Hover card",
      "Popover",
      "Sheet",
      "Tooltip",
    ]);
    expect(countLabel(overlays.length)).toBe("9 components");
  });

  it("hides the chip of a category with no released item", () => {
    const chips = visibleChips(staging).map((chip) => chip.label);
    expect(chips).toEqual([
      "All",
      "Inputs & forms",
      "Overlays",
      "Navigation",
      "Data display",
      "Feedback",
      "Layout",
      "Date & time",
      "Media",
      "AI & chat",
      "Advanced",
    ]);
    const one = indexEntries([{ ...doc("dialog"), isNew: false }]);
    expect(visibleChips(one).map((chip) => chip.label)).toEqual(["All", "Overlays"]);
  });

  it("gives a card one chip per third-party library it is built on, by name (D-207)", () => {
    const libraries = (name: string) => staging.find((entry) => entry.name === name)?.libraries;
    expect(libraries("data-table")).toEqual(["TanStack Table", "TanStack Virtual"]);
    expect(libraries("chart")).toEqual(["Recharts"]);
    expect(libraries("code-block")).toEqual(["Shiki"]);
    expect(libraries("phone-input")).toEqual(["libphonenumber-js"]);
    expect(libraries("calendar")).toEqual(["temporal-polyfill"]);
    expect(libraries("button")).toEqual([]);
  });

  it("puts each core item under its index category", () => {
    const category = (name: string) => staging.find((entry) => entry.name === name)?.category;
    expect(category("button")).toBe("inputs-forms");
    expect(category("file-upload")).toBe("media");
    expect(category("carousel")).toBe("media");
    expect(category("aspect-ratio")).toBe("media");
    expect(category("calendar")).toBe("date-time");
    expect(category("sheet")).toBe("overlays");
    // Items with no index category get a page but no card.
    expect(doc("theme-provider").category).toBeUndefined();
    expect(staging.map((entry) => entry.name)).not.toContain("theme-provider");
  });

  it('finds Calendar, Date picker and Date range picker for "date"', () => {
    const found = filterEntries(staging, { category: "all", query: "date" });
    expect(found.map((entry) => entry.title)).toEqual([
      "Calendar",
      "Date picker",
      "Date range picker",
    ]);
  });

  it("matches a keyword only from the start of one of its words", () => {
    const entry: IndexEntry = {
      name: "x",
      title: "X",
      category: "layout",
      keywords: ["auto update", "side panel"],
      radix: true,
      isNew: false,
      libraries: [],
      preview: false,
    };
    expect(matchesQuery(entry, "panel")).toBe(true);
    expect(matchesQuery(entry, "date")).toBe(false);
  });

  it("leaves nothing for a query with no match, for the empty message", () => {
    expect(filterEntries(staging, { category: "all", query: "zebra" })).toEqual([]);
  });

  it("opens a kit card's demo and tags it Demo", () => {
    const kit: ComponentPageData = {
      ...doc("dialog"),
      name: "gantt-chart",
      title: "Gantt chart",
      category: "advanced",
      demo: "/kits/planning",
      isNew: false,
    };
    const entries = indexEntries([kit]);
    expect(entries[0]?.demo).toBe("/kits/planning");
    expect(visibleChips(entries).map((chip) => chip.label)).toEqual(["All", "Advanced"]);
  });

  it("leaves an item that is not released out of the production index and its count", () => {
    const production = [
      indexItem("dialog", "stable"),
      indexItem("sheet", "preview"),
      indexItem("theme-provider", "stable"),
    ];
    const pages = componentPagesFor(docs, production, today);
    expect(pages.map((page) => page.name)).toEqual(["dialog", "sheet", "theme-provider"]);
    expect(pages.find((page) => page.name === "sheet")?.status).toBe("preview");
    const cards = indexEntries(pages);
    expect(cards.map((entry) => entry.name)).toEqual(["dialog", "sheet"]);
    expect(countLabel(cards.length)).toBe("2 components");
  });

  it("marks an item New while its first published version is under 60 days old", () => {
    expect(isNewItem("2026-11-01", today)).toBe(true);
    expect(isNewItem("2026-10-07T12:00:00Z", today)).toBe(true);
    expect(isNewItem("2026-10-01", today)).toBe(false);
    expect(isNewItem(undefined, today)).toBe(false);
    const pages = componentPagesFor(
      docs,
      [indexItem("dialog", "stable", { publishedAt: "2026-11-20" }), indexItem("sheet", "stable")],
      today,
    );
    expect(indexEntries(pages).map((entry) => [entry.name, entry.isNew])).toEqual([
      ["dialog", true],
      ["sheet", false],
    ]);
  });

  it('marks Base UI-only items, which show "Base UI only" under Radix', () => {
    const baseUiOnly = staging.filter((entry) => !entry.radix).map((entry) => entry.name);
    expect(baseUiOnly.sort()).toEqual([
      "autocomplete",
      "combobox",
      "date-range-picker",
      "meter",
      "number-field",
      "phone-input",
      "time-zone-select",
    ]);
  });

  it("keeps the primitives choice in kolam-docs-preview and uses it for the previews", () => {
    expect(parsePreviewSettings('{"primitives":"radix"}')).toEqual({
      theme: "kolam",
      mode: "light",
      primitives: "radix",
      look: "flat",
      rail: "open",
      device: "desktop",
      zoom: "fit",
      railTab: "style",
    });
    expect(parsePreviewSettings("not json").primitives).toBe("base-ui");
    expect(previewUrl("dialog", { primitives: "radix" })).toBe("/preview/dialog?primitives=radix");
  });
});

describe("US-CMP-40 Cover every shadcn/ui component and more", () => {
  it("counts the production index as the released items with an index category", () => {
    const pages = componentPagesFor(
      docs,
      [indexItem("dialog", "stable"), indexItem("placeholder", "stable")],
      today,
    );
    expect(indexEntries(pages)).toHaveLength(1);
  });

  it.each([
    ["Command", "command-palette"],
    ["Sonner", "toast"],
    ["Empty", "empty-state"],
    ["Form", "field"],
  ])("finds the Kolam item when the reader filters the index for %s", (shadcn, kolam) => {
    const found = filterEntries(staging, { category: "all", query: shadcn });
    expect(found.map((entry) => entry.name)).toContain(kolam);
  });

  it("lists every shadcn/ui component on the staging coverage page, planned ones with their phase", () => {
    const entries = coverage as CoverageEntry[];
    const rows = coverageRows(entries, docs, "staging");
    expect(rows).toHaveLength(66);
    expect(rows.find((row) => row.shadcn === "Sonner")).toEqual({
      shadcn: "Sonner",
      kolam: "toast",
      title: "Toast",
      renamed: true,
    });
    expect(rows.find((row) => row.shadcn === "Chart")).toEqual({
      shadcn: "Chart",
      kolam: "chart",
      title: "Chart",
      renamed: false,
    });
    const planned = coverageRows(
      [{ shadcn: "Map", kolam: "map", planned: true, phase: 11 }],
      docs,
      "staging",
    );
    expect(planned).toEqual([{ shadcn: "Map", kolam: "map", renamed: false, plannedPhase: 11 }]);
    expect(coverageLead(planned, 1)).not.toMatch(/^Every/);
  });

  it("names no unreleased item on the production coverage page", () => {
    const entries = coverage as CoverageEntry[];
    const released = [doc("dialog"), doc("toast")];
    const rows = coverageRows(entries, released, "production");
    expect(rows.map((row) => row.kolam)).toEqual(["dialog", "toast"]);
    const all = entries.map((entry) => ({ name: entry.kolam, title: entry.shadcn }));
    expect(coverageLead(coverageRows(entries, all, "production"), entries.length)).toMatch(
      /^Every one of the 66 shadcn\/ui components has a Kolam item/,
    );
  });

  it("lists the components only Kolam has", () => {
    const extras = onlyInKolam(coverage as CoverageEntry[], docs).map((page) => page.name);
    expect(extras).toEqual(expect.arrayContaining(["autocomplete", "color-picker", "stepper"]));
    expect(extras).not.toContain("dialog");
    expect(extras).not.toContain("theme-provider");
  });
});
