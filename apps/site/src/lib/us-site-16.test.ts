import { createSearchAPI } from "fumadocs-core/search/server";
import { describe, expect, it } from "vitest";
import type { RegistryItem } from "./registry-items";
import { groupResults, resultCountText, searchGroupLetters, searchParams } from "./search";
import { oramaIndexes, searchDocuments, searchEntries } from "./search-index";

const item = (
  name: string,
  title: string,
  kind: "component" | "block",
  meta: Record<string, unknown> = {},
  pro = false,
): RegistryItem => ({ name, title, kind, version: "1.0.0", status: "stable", pro, meta });

const items: RegistryItem[] = [
  item("date-picker", "Date picker", "component", { category: "inputs-forms" }),
  item("date-range-picker", "Date range picker", "component", { category: "inputs-forms" }),
  item("calendar", "Calendar", "component", { category: "data-display", keywords: ["date"] }),
  item("button", "Button", "component", { category: "inputs-forms" }),
  item(
    "booking-01",
    "Booking page with date and time slots",
    "block",
    { category: "application", group: "planning", preview: "/preview/booking-01" },
    true,
  ),
];
const docs = [
  {
    url: "/docs/dates",
    title: "Dates and time zones",
    breadcrumb: ["Docs", "Guides"],
    headings: ["Time zones"],
  },
  {
    url: "/docs/installation",
    title: "Installation",
    breadcrumb: ["Docs", "Getting started"],
    headings: ["1. Create a project", "2. Run init"],
  },
];

async function search(query: string, shippedPhase: 2 | 4 | 6) {
  const documents = searchDocuments({ docs, items, phaseContext: { shippedPhase } });
  const api = createSearchAPI("simple", { indexes: oramaIndexes(documents), search: searchParams });
  const entries = new Map(searchEntries(documents).map((entry) => [entry.url, entry]));
  const found = await api.search(query);
  return groupResults(
    found.map((result) => result.url),
    entries,
  );
}

describe("US-SITE-16 See grouped results as I type", () => {
  it("groups results as Components, Blocks, Docs, in that order", async () => {
    const sections = await search("date", 4);
    expect(sections.map((section) => section.heading)).toEqual(["Components", "Blocks", "Docs"]);
    expect(sections[0]?.entries.map((entry) => entry.title)).toEqual([
      "Date picker",
      "Date range picker",
      "Calendar",
    ]);
    expect(sections[1]?.entries.map((entry) => entry.title)).toEqual([
      "Booking page with date and time slots",
    ]);
    expect(sections[2]?.entries.map((entry) => entry.title)).toEqual(["Dates and time zones"]);
  });

  it("shows each result's letter icon, title and path", async () => {
    const [components, blocks, docsGroup] = await search("date", 4);
    expect(components?.entries[0]).toMatchObject({
      title: "Date picker",
      path: "Components / Inputs & forms",
    });
    expect(blocks?.entries[0]?.path).toBe("Blocks / Planning");
    expect(docsGroup?.entries[0]?.path).toBe("Docs / Guides");
    expect(searchGroupLetters).toEqual({
      components: "C",
      blocks: "B",
      motion: "M",
      docs: "D",
    });
  });

  it("shows no block results until phase 4 ships", async () => {
    const sections = await search("date", 2);
    expect(sections.map((section) => section.heading)).toEqual(["Components", "Docs"]);
  });

  it("tags Pro blocks only once phase 6 ships", async () => {
    expect((await search("booking", 4))[0]?.entries[0]?.pro).toBeUndefined();
    expect((await search("booking", 6))[0]?.entries[0]?.pro).toBe(true);
  });

  it("shows at most five results per group", () => {
    const many = Array.from({ length: 8 }, (_, i) => ({
      url: `/docs/components/c${i}`,
      title: `C${i}`,
      group: "components" as const,
      path: "Components",
    }));
    const sections = groupResults(
      many.map((entry) => entry.url),
      new Map(many.map((entry) => [entry.url, entry])),
    );
    expect(sections[0]?.entries).toHaveLength(5);
  });

  it("matches headings and aliases, and still matches with a one-letter typo", async () => {
    expect((await search("run init", 2)).flatMap((s) => s.entries.map((e) => e.title))).toContain(
      "Installation",
    );
    expect((await search("calender", 2))[0]?.entries[0]?.title).toBe("Calendar");
    expect((await search("date range", 2))[0]?.entries[0]?.title).toBe("Date range picker");
  });

  it("searches fast enough to update on every keystroke", async () => {
    const documents = searchDocuments({ docs, items, phaseContext: { shippedPhase: 4 } });
    const api = createSearchAPI("simple", {
      indexes: oramaIndexes(documents),
      search: searchParams,
    });
    await api.search("warm");
    const start = performance.now();
    for (const query of ["d", "da", "dat", "date"]) await api.search(query);
    expect((performance.now() - start) / 4).toBeLessThan(100);
  });

  it("announces how many results there are", () => {
    expect(resultCountText(0)).toBe("No results");
    expect(resultCountText(1)).toBe("1 result");
    expect(resultCountText(7)).toBe("7 results");
  });
});
