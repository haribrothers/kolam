import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { effectHints } from "./effect-samples";
import {
  libraryFamilyLabel,
  libraryItemUrl,
  libraryPageOf,
  libraryPath,
  movedLibraryPages,
} from "./motion-library";
import type { RegistryItem } from "./registry-items";
import { groupResults, searchGroups } from "./search";
import { searchDocuments, searchEntries } from "./search-index";
import { searchablePages } from "./site-nav";

const root = path.resolve(import.meta.dirname, "../../../..");

const item = (name: string, kind: "component" | "effect", meta: RegistryItem["meta"]) =>
  ({
    name,
    title: name,
    kind,
    version: "0.1.0",
    status: "internal",
    pro: false,
    meta,
  }) as RegistryItem;

const items = [
  item("marquee", "component", { family: "carousels" }),
  item("glow-card", "component", { family: "cards" }),
  item("pulli-field", "component", { family: "backgrounds", group: "dots-grids" }),
  item("ripple", "effect", { family: "component-effects" }),
  item("button", "component", { category: "inputs-forms" }),
];

describe("US-MOT-47 the pages items sit on", () => {
  it.each([
    ["text", "/effects"],
    ["cards", "/effects"],
    ["carousels", "/effects"],
    ["scroll", "/effects"],
    ["pointer", "/effects"],
    ["navigation", "/effects"],
    ["showpieces", "/effects"],
    ["backgrounds", "/backgrounds"],
    ["component-effects", "/interactions"],
    ["feedback", "/interactions"],
    ["controls", "/interactions"],
  ])("puts the %s family at %s", (family, href) => {
    expect(libraryPageOf(family).href).toBe(href);
    expect(libraryItemUrl("item", family)).toBe(`${href}/item`);
  });

  it("names a background's place by its group", () => {
    expect(libraryPath({ family: "backgrounds", group: "dots-grids" })).toBe(
      "Backgrounds / Dots & grids",
    );
    expect(libraryPath({ family: "carousels" })).toBe("Effects / Carousels");
    expect(libraryFamilyLabel({ family: "feedback" })).toBe("Feedback");
  });

  it("moves every shipped page to where its item is now", () => {
    expect(movedLibraryPages).toEqual({
      "/effects/pulli-field": "/backgrounds/pulli-field",
      "/effects/spotlight-card": "/effects/glow-card",
      "/effects/number-ticker": "/effects/number-roll",
      "/effects/ripple": "/interactions/ripple",
      "/effects/specular": "/interactions/specular",
      "/effects/kolam-spinner": "/interactions/kolam-spinner",
      "/effects/kolam-check": "/interactions/kolam-check",
      "/effects/kolam-pattern": "/interactions/kolam-pattern",
      "/effects/liquid-glass": "/interactions/glass-refraction",
      "/backgrounds/beam-lines": "/effects/beam-lines",
      "/backgrounds/beam-lines/playground": "/effects/beam-lines/playground",
    });
  });
});

describe("US-MOT-47 the Motion group in search", () => {
  const documents = searchDocuments({
    docs: [],
    items,
    presets: [{ name: "tilt-in", groupTitle: "Enter" }],
    site: { pages: searchablePages({ shippedPhase: 1 }, "staging") },
    environment: "staging",
    phaseContext: { shippedPhase: 1 },
  });
  const entries = new Map(searchEntries(documents).map((entry) => [entry.url, entry]));

  it("comes after Examples and holds presets, effects, backgrounds and interactions", () => {
    expect(searchGroups.indexOf("motion")).toBe(searchGroups.indexOf("examples") + 1);
    const motion = [...entries.values()].filter((entry) => entry.group === "motion");
    expect(motion.map(({ url, path: place }) => [url, place])).toEqual([
      ["/effects/glow-card", "Effects / Cards"],
      ["/effects/marquee", "Effects / Carousels"],
      ["/backgrounds/pulli-field", "Backgrounds / Dots & grids"],
      ["/interactions/ripple", "Interactions / Component effects"],
      ["/motion/tilt-in", "Motion / Enter"],
    ]);
    expect(entries.get("/docs/components/button")?.group).toBe("components");
  });

  it.each(["Motion", "Effects", "Backgrounds", "Interactions"])(
    "lists the %s page under Pages when its title matches",
    (title) => {
      const [first] = groupResults([...entries.keys()], entries, { query: title.toLowerCase() });
      expect(first?.group).toBe("pages");
      expect(first?.entries.map((entry) => entry.title)).toContain(title);
    },
  );
});

describe("US-MOT-47 the quiet zone's off switch", () => {
  it("says the text is unprotected", () => {
    expect(effectHints("pulli-field", { quietZone: "off" })).toEqual([
      {
        id: "hint-unprotected",
        text: "The quiet zone is off. Text over this background may be hard to read.",
      },
    ]);
    expect(effectHints("pulli-field", { quietZone: "soft" })).toEqual([]);
  });
});

describe("US-MOT-47 the old names", () => {
  const old = /spotlight-?card|number-?ticker|liquid-?glass|fadeEdges/i;
  const skipped = new Set([
    "node_modules",
    "dist",
    ".next",
    ".open-next",
    ".turbo",
    ".wrangler",
    "test-results",
  ]);
  const text = /\.(tsx?|mjs|json|mdx?|css|txt|ya?ml)$/;

  function* files(folder: string): Generator<string> {
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      if (skipped.has(entry.name)) continue;
      const file = path.join(folder, entry.name);
      if (entry.isDirectory()) yield* files(file);
      else if (entry.isFile() && text.test(entry.name)) yield file;
    }
  }

  it("are left only in the redirects, the changelogs and the tests that check they are gone", () => {
    const found = ["apps", "packages", "skills", "templates", "scripts"]
      .flatMap((folder) => [...files(path.join(root, folder))])
      .filter((file) => !/CHANGELOG\.md$|us-mot-47/.test(file))
      .filter((file) => old.test(file) || old.test(readFileSync(file, "utf8")))
      .map((file) => path.relative(root, file));
    expect(found).toEqual(["apps/site/src/lib/motion-library.ts"]);
  }, 30_000);
});
