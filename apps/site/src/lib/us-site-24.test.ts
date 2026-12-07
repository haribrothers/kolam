import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { checkPathLinks, checkRoadmap } from "./content-check";
import {
  planWords,
  roadmapByColumn,
  roadmapColumns,
  roadmapSchema,
  suggestFeatureUrl,
} from "./roadmap";

const file = new URL("../../content/roadmap.json", import.meta.url);
const source = await readFile(file, "utf8");
const { items } = roadmapSchema.parse(JSON.parse(source));
const roadmap = (data: unknown) => ({
  file: "content/roadmap.json",
  source: JSON.stringify(data, null, 2),
});

describe("US-SITE-24 See what's coming on the roadmap", () => {
  it("has three columns, Now, Next and Later, in that order", () => {
    expect(roadmapColumns.map((column) => column.label)).toEqual(["Now", "Next", "Later"]);
    const columns = roadmapByColumn(items);
    expect(columns.map((column) => column.id)).toEqual(["now", "next", "later"]);
    for (const column of columns) expect(column.items.length).toBeGreaterThan(0);
    expect(columns.reduce((count, column) => count + column.items.length, 0)).toBe(items.length);
  });

  it("gives every item a title, an area and a column", () => {
    for (const item of items) {
      expect(item.title.length).toBeGreaterThan(0);
      expect(item.area.length).toBeGreaterThan(0);
    }
    expect(roadmapSchema.safeParse({ items: [{ title: "x", area: "y" }] }).success).toBe(false);
    expect(
      roadmapSchema.safeParse({ items: [{ title: "x", area: "y", column: "soon" }] }).success,
    ).toBe(false);
    expect(
      roadmapSchema.safeParse({
        items: [{ title: "x", area: "y", column: "now", href: "https://kolamui.com" }],
      }).success,
    ).toBe(false);
  });

  it("opens the Ideas category of the repository's discussions for a suggestion", () => {
    expect(suggestFeatureUrl).toBe(
      "https://github.com/haribrothers/kolam/discussions/categories/ideas",
    );
  });

  it("lists nothing that Kolam has ruled out", () => {
    const text = items.map((item) => `${item.title} ${item.area}`).join("\n");
    expect(text).not.toMatch(/\bVue\b|React Native|Svelte|VS Code/i);
  });

  it("names no plan and no price before pricing is public", () => {
    expect(
      checkRoadmap({ file: "content/roadmap.json", source }, { shippedPhase: 1 }).errors,
    ).toEqual([]);
    expect(planWords("Kolam Studio theme editor")).toEqual([]);
    expect(planWords("Team calendar and prices from $49")).toEqual(["Team", "prices", "$4"]);
    expect(planWords("Reduce prop drilling in teams of components")).toEqual([]);

    const paid = roadmap({
      items: [
        { title: "Pro accounts and licences", area: "Accounts", column: "now" },
        { title: "Kolam Studio theme editor", area: "Studio", column: "next" },
      ],
    });
    expect(checkRoadmap(paid, { shippedPhase: 5 }).errors).toEqual([
      'content/roadmap.json: "Pro accounts and licences" names a plan or a price (Pro) before pricing is public',
    ]);
    expect(checkRoadmap(paid, { shippedPhase: 6 }).errors).toEqual([]);
  });

  it("fails the build on a roadmap that isn't valid", () => {
    expect(checkRoadmap({ file: "content/roadmap.json", source: "{" }).errors[0]).toMatch(
      /isn't valid JSON/,
    );
    expect(
      checkRoadmap(roadmap({ items: [{ title: "x", area: "y", column: "soon" }] })).errors[0],
    ).toMatch(/^content\/roadmap\.json: items\.0\.column /);
  });

  it("fails the build on a link to a page that isn't public, naming the file and the link", () => {
    const linked = roadmap({
      items: [
        { title: "Studio builder", area: "Studio", column: "later", href: "/studio" },
        { title: "Figma plugin", area: "Figma", column: "later", href: "/docs/figma" },
        { title: "Theming", area: "Docs", column: "now", href: "/docs/theming" },
        { title: "Gone", area: "Docs", column: "now", href: "/docs/gone" },
      ],
    });
    const pages = {
      published: new Set(["/docs/theming"]),
      heldBack: new Map([
        ["/studio", "ships in phase 5"],
        ["/docs/figma", "release: internal, phase 10"],
      ]),
    };
    const production = checkPathLinks([linked], pages, "production");
    expect(production.errors).toEqual([
      "content/roadmap.json:7 links to /studio, which isn't public (ships in phase 5)",
      "content/roadmap.json:13 links to /docs/figma, which isn't public (release: internal, phase 10)",
      "content/roadmap.json:25 links to /docs/gone, which doesn't exist",
    ]);
    const staging = checkPathLinks([linked], pages, "staging");
    expect(staging.errors).toHaveLength(2);
    expect(staging.warnings).toEqual([
      "content/roadmap.json:25 links to /docs/gone, which doesn't exist",
    ]);
  });
});
