import { describe, expect, it } from "vitest";
import { popularLinks, searchQueryFromPath } from "./site-nav";

describe("US-SITE-14 404 page", () => {
  it("prefills the search with the last path segment, dashes turned into spaces", () => {
    expect(searchQueryFromPath("/docs/date-range-picker")).toBe("date range picker");
    expect(searchQueryFromPath("/old/getting-started/")).toBe("getting started");
    expect(searchQueryFromPath("/caf%C3%A9-menu")).toBe("café menu");
    expect(searchQueryFromPath("/%E0%A4%A")).toBe("%E0%A4%A");
    expect(searchQueryFromPath("/")).toBe("");
  });

  it("links Installation and Components, and Blocks once phase 4 ships", () => {
    const labels = (phase: number) =>
      popularLinks({ shippedPhase: phase as never }).map((link) => link.label);
    expect(labels(1)).toEqual(["Installation", "Components"]);
    expect(labels(4)).toEqual(["Installation", "Components", "Blocks"]);
    expect(popularLinks().map((link) => link.href)).toEqual([
      "/docs/installation",
      "/docs/components",
      "/blocks",
    ]);
  });
});
