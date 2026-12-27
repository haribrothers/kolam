import { readdirSync, readFileSync } from "node:fs";
import { tokens } from "@kolamui/tokens";
import { describe, expect, it } from "vitest";
import { type GalleryEffect, galleryEffects, releasedEffects } from "./effects-gallery";
import {
  elsewhereCounts,
  emptyMessage,
  matchesQuery,
  noFilter,
  readFilter,
  writeFilter,
} from "./library-search";
import { componentMomentRows } from "./motion-docs";
import { libraryPages } from "./motion-library";

const uiSrc = new URL("../../../../packages/ui/src/", import.meta.url);

/** Every component as its page records it: its title and the moments it reads. */
const pages = readdirSync(uiSrc, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => {
    const item = JSON.parse(readFileSync(new URL(`${entry.name}/item.json`, uiSrc), "utf8")) as {
      name: string;
      title: string;
      moments?: Record<string, string[]>;
    };
    return {
      name: item.name,
      title: item.title,
      moments: Object.values(item.moments ?? {}).map((names) => ({ tokens: names })),
    };
  });

describe("US-MOT-42 the family chips", () => {
  it("are the three pages' families, in order", () => {
    const labels = (page: keyof typeof libraryPages) =>
      libraryPages[page].families.map(({ label }) => label);
    expect(labels("effects")).toEqual([
      "Text",
      "Cards",
      "Carousels",
      "Scroll",
      "Pointer",
      "Navigation",
      "Showpieces",
    ]);
    expect(labels("backgrounds")).toEqual([
      "Dots & grids",
      "Light & colour",
      "Flowing shaders",
      "Kolam originals",
    ]);
    expect(labels("interactions")).toEqual(["Component effects", "Feedback", "Controls"]);
  });
});

describe("US-MOT-42 the address", () => {
  const families = ["text", "cards"];

  it("keeps the family, 3D only and the search, and the page's other values", () => {
    const filter = { family: "cards", depth: true, query: " glow " };
    const search = writeFilter("?ref=home", filter);
    expect(search).toBe("?ref=home&family=cards&3d=1&q=glow");
    expect(readFilter(search, families)).toEqual({ ...filter, query: "glow" });
    expect(writeFilter(search, noFilter)).toBe("?ref=home");
    expect(writeFilter("", noFilter)).toBe("");
  });

  it("shows everything for a family the page doesn't have", () => {
    expect(readFilter("?family=shaders", families).family).toBe("all");
  });
});

describe("US-MOT-42 the search box", () => {
  const entry = {
    name: "tilt-card",
    title: "Tilt card",
    description: "Leans towards the pointer.",
    keywords: ["parallax"],
  };

  it("finds words in any order in the name, the title, the line and the keywords", () => {
    for (const query of ["tilt", "CARD tilt", "tilt-card", "pointer", "parallax", "", "  "]) {
      expect(matchesQuery(entry, query), query).toBe(true);
    }
    expect(matchesQuery(entry, "tilt marquee")).toBe(false);
  });

  it("counts the matches on the other pages, and none before anything is typed", () => {
    const entries = [
      { ...entry, page: "effects" as const },
      { name: "tilt-button", title: "Tilt button", page: "interactions" as const },
      { name: "ripple", title: "Ripple", page: "interactions" as const },
    ];
    expect(elsewhereCounts(entries, "tilt")).toEqual([
      { page: "effects", count: 1 },
      { page: "interactions", count: 1 },
    ]);
    expect(elsewhereCounts(entries, "ripple")).toEqual([{ page: "interactions", count: 1 }]);
    expect(elsewhereCounts(entries, " ")).toEqual([]);
  });

  it("says what matched nothing in the page's own noun, and what to do next", () => {
    expect(emptyMessage({ ...noFilter, query: "glow" }, "effects", undefined)).toBe(
      'No effects match "glow". Try another word or clear the filters.',
    );
    expect(emptyMessage({ ...noFilter, query: "glow" }, "backgrounds", "Dots & grids")).toBe(
      'No backgrounds match "glow". Try another word or clear the filters.',
    );
    expect(emptyMessage({ ...noFilter, family: "scroll" }, "effects", "Scroll")).toBe(
      "Nothing in Scroll yet. Pick another family or clear the filters.",
    );
    expect(emptyMessage({ ...noFilter, depth: true }, "backgrounds", undefined)).toBe(
      "No 3D backgrounds here yet. Switch off 3D only or clear the filters.",
    );
  });
});

describe("US-MOT-42 what is released", () => {
  it("gives a card only to the items the build has a page for, with their tags", () => {
    const cards = releasedEffects(galleryEffects, [
      { name: "marquee", tags: ["3d"], keywords: ["logos"] },
      { name: "button" },
    ]);
    expect(cards.map(({ name }) => name)).toEqual(["marquee"]);
    expect(cards[0]).toMatchObject({
      tags: ["3d"],
      keywords: ["logos"],
    } satisfies Partial<GalleryEffect>);
    expect(releasedEffects(galleryEffects, [])).toEqual([]);
  });
});

describe("US-MOT-42 the component moments", () => {
  const rows = componentMomentRows(tokens, pages);

  it("lists every moment token, each read by at least one component", () => {
    expect(rows.map(({ name }) => name)).toEqual(
      tokens.motion.moments.tokens.map(({ name }) => name),
    );
    for (const row of rows) expect(row.components.length, row.name).toBeGreaterThan(0);
  });

  it("names the components whose files read the moment", () => {
    const readers = (name: string) =>
      rows.find((row) => row.name === name)?.components.map((component) => component.title);
    expect(readers("press-scale")).toEqual(["Button", "Toggle", "Toggle group"]);
    expect(readers("toast-enter-y")).toEqual(["Toast"]);
  });
});
