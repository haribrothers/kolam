import { describe, expect, it } from "vitest";
import {
  chipCounts,
  groupResults,
  inScope,
  parseScope,
  type SearchEntry,
  scopeChip,
  scopeGroup,
  scopeListing,
} from "./search";

const entry = (
  url: string,
  title: string,
  group: SearchEntry["group"],
  kind?: SearchEntry["kind"],
) => ({ url, title, group, path: "", ...(kind ? { kind } : {}) }) as SearchEntry;

const themes = Array.from({ length: 9 }, (_, i) =>
  entry(`/themes?theme=t${i}`, `Theme ${i}`, "styling", "theme"),
);
const all: SearchEntry[] = [
  entry("/type", "Type", "pages"),
  entry("/docs/components/button", "Button", "components"),
  ...Array.from({ length: 7 }, (_, i) =>
    entry(`/docs/components/c${i}`, `Card ${i}`, "components"),
  ),
  entry("/icons?icon=calendar", "calendar", "icons"),
  ...themes,
  entry("/looks?look=glass", "Glass", "styling", "look"),
  entry("/type?font=inter", "Inter", "styling", "font"),
  entry("/type?pairing=editorial", "Editorial", "styling", "pairing"),
  entry("/docs/installation", "Installation", "docs"),
];

describe("US-SITE-36 Narrow search with scope chips and typed filters", () => {
  it("turns a prefix at the start of the field into a scope, plurals and type: too", () => {
    expect(parseScope("icon:arrow")).toEqual({ scope: "icons", rest: "arrow" });
    expect(parseScope("icons:")).toEqual({ scope: "icons", rest: "" });
    expect(parseScope("Theme: pea")).toEqual({ scope: "themes", rest: "pea" });
    expect(parseScope("type:")).toEqual({ scope: "fonts", rest: "" });
    expect(parseScope("fonts:inter")?.scope).toBe("fonts");
    expect(parseScope("look:")?.scope).toBe("looks");
    expect(parseScope("components:date")?.scope).toBe("components");
    expect(parseScope("block:")?.scope).toBe("blocks");
    expect(parseScope("examples:")?.scope).toBe("examples");
    expect(parseScope("doc:")?.scope).toBe("docs");
    expect(parseScope("pages:")?.scope).toBe("pages");
  });

  it("leaves a prefix mid-query, an unknown word or a scope the build lacks as plain text", () => {
    expect(parseScope("arrow icon:")).toBeUndefined();
    expect(parseScope("zebra:")).toBeUndefined();
    expect(parseScope("icon")).toBeUndefined();
    expect(parseScope("block:", ["all", "components"])).toBeUndefined();
  });

  it("narrows theme:, look: and font: within Styling, and selects the Styling chip", () => {
    expect(scopeGroup("themes")).toBe("styling");
    expect(scopeChip("themes")).toBe("styling");
    expect(scopeChip("fonts")).toBe("styling");
    expect(scopeChip("icons")).toBe("icons");
    expect(scopeChip("pages")).toBeUndefined();
    const fonts = all.filter((each) => inScope(each, "fonts")).map((each) => each.title);
    expect(fonts).toEqual(["Inter", "Editorial"]);
    expect(all.filter((each) => inScope(each, "styling"))).toHaveLength(12);
  });

  it("lists every item of a scope chosen with nothing typed", () => {
    const listing = scopeListing(all, "themes");
    expect(listing).toHaveLength(1);
    expect(listing[0]?.heading).toBe("Themes");
    expect(listing[0]?.entries).toHaveLength(9);
    expect(scopeListing(all, "components")[0]?.entries).toHaveLength(8);
  });

  it("counts each chip's matches, All counting every group before the limits", () => {
    const map = new Map(all.map((each) => [each.url, each]));
    const sections = groupResults(
      all.map((each) => each.url),
      map,
      { query: "" },
    );
    expect(sections.find((section) => section.group === "components")?.entries).toHaveLength(5);
    const counts = chipCounts(sections);
    expect(counts).toMatchObject({
      components: 8,
      icons: 1,
      styling: 12,
      docs: 1,
      blocks: 0,
      examples: 0,
    });
    expect(counts.all).toBe(all.length);
  });
});
