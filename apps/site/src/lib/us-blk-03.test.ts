import { describe, expect, it } from "vitest";
import {
  blockCategories,
  blockSearchParams,
  blockSort,
  blockSorts,
  galleryBlocks,
  searchBlocks,
  sortCategories,
} from "./blocks.ts";
import type { RegistryItem } from "./registry-items.ts";

const item = (name: string, title: string, category: string, group: string, updatedAt?: string) =>
  ({
    name,
    title,
    kind: "block",
    version: "0.1.0",
    status: "stable",
    meta: { category, group, preview: `/preview/${name}`, updatedAt },
  }) as unknown as RegistryItem;

const categories = blockCategories(
  galleryBlocks([
    item("hero-01", "Centered hero", "marketing", "hero-sections", "2026-11-02"),
    item("hero-10", "Video hero", "marketing", "hero-sections", "2026-12-01"),
    item("pricing-02", "Three tiers", "marketing", "pricing", "2026-12-18"),
    item("pricing-01", "Two tiers", "marketing", "pricing", "2026-12-18"),
    item("table-01", "Customers and their pricing plan", "application", "data-tables"),
  ]),
);
const names = (query: string, sort: "newest" | "name" = "newest") =>
  searchBlocks(categories, query, sort).map((block) => block.name);

describe("US-BLK-03 Search and sort blocks", () => {
  it("finds blocks by id, title or category, whatever the case", () => {
    expect(names("hero-10")).toEqual(["hero-10"]);
    expect(names("CENTERED")).toEqual(["hero-01"]);
    expect(names("Hero sections")).toEqual(["hero-10", "hero-01"]);
    expect(names("pricing")).toEqual(["pricing-01", "pricing-02", "table-01"]);
    expect(names("  hero  video ")).toEqual(["hero-10"]);
    expect(names("refnds")).toEqual([]);
  });

  it("offers Newest, the default, and Name (A–Z), and no Popular", () => {
    expect(blockSorts.map((sort) => sort.label)).toEqual(["Newest", "Name (A–Z)"]);
    expect(blockSort(null)).toBe("newest");
    expect(blockSort("popular")).toBe("newest");
    expect(blockSort("name")).toBe("name");
  });

  it("orders by the last change, latest first and undated last, or by id", () => {
    expect(names("0")).toEqual(["pricing-01", "pricing-02", "hero-10", "hero-01", "table-01"]);
    expect(names("0", "name")).toEqual([
      "hero-01",
      "hero-10",
      "pricing-01",
      "pricing-02",
      "table-01",
    ]);
  });

  it("orders the category cards the same way", () => {
    const labels = (sort: "newest" | "name") =>
      sortCategories(categories, sort).map((category) => category.label);
    expect(labels("newest")).toEqual(["Pricing & testimonials", "Hero sections", "Data tables"]);
    expect(labels("name")).toEqual(["Data tables", "Hero sections", "Pricing & testimonials"]);
  });

  it("keeps only what isn't the default in the address", () => {
    expect(blockSearchParams("pricing", "name")).toBe("q=pricing&sort=name");
    expect(blockSearchParams(" pricing ", "newest")).toBe("q=pricing");
    expect(blockSearchParams(" ", "newest")).toBe("");
  });
});
