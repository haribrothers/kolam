import { describe, expect, it } from "vitest";
import { themeScript, themeStorageKey } from "../components/site/theme-script";
import { showsLooksPage } from "./looks-page";
import { showsMotionPages } from "./motion-pages";
import {
  currentSection,
  headerNav,
  showsOpenStudio,
  showsPreviewChip,
  studioPath,
} from "./site-nav";

const labels = (shippedPhase: number, environment: "staging" | "production" = "production") =>
  headerNav({ shippedPhase: shippedPhase as never }, environment).map((link) => link.label);

describe("US-SITE-07 site header and theme toggle", () => {
  it("lists every section once all their phases have shipped", () => {
    expect(labels(6)).toEqual([
      "Docs",
      "Components",
      "Icons",
      "Motion",
      "Effects",
      "Blocks",
      "Templates",
      "Themes",
      "Looks",
      "Studio",
      "Pricing",
    ]);
  });

  it("hides Icons, Motion, Effects and Looks until phase 3, Blocks and Templates until 4, Studio until 5 and Pricing until 6", () => {
    expect(labels(1)).toEqual(["Docs", "Components", "Themes"]);
    expect(labels(2)).toEqual(["Docs", "Components", "Themes"]);
    expect(labels(3)).toEqual([
      "Docs",
      "Components",
      "Icons",
      "Motion",
      "Effects",
      "Themes",
      "Looks",
    ]);
    expect(labels(4)).toEqual([
      "Docs",
      "Components",
      "Icons",
      "Motion",
      "Effects",
      "Blocks",
      "Templates",
      "Themes",
      "Looks",
    ]);
    expect(labels(5)).toContain("Studio");
    expect(labels(5)).not.toContain("Pricing");
    expect(labels(6)).toContain("Pricing");
  });

  it("shows Icons, Motion, Effects and Looks on staging before phase 3 ships, and nothing else early", () => {
    const early = ["Docs", "Components", "Icons", "Motion", "Effects", "Themes", "Looks"];
    expect(labels(1, "staging")).toEqual(early);
    expect(labels(2, "staging")).toEqual(early);
    expect(labels(6, "staging")).toEqual(labels(6, "production"));
  });

  it("links Motion to the preset gallery and Effects to the effects gallery", () => {
    const nav = headerNav({ shippedPhase: 1 }, "staging");
    expect(nav.find((link) => link.label === "Motion")?.href).toBe("/motion");
    expect(nav.find((link) => link.label === "Effects")?.href).toBe("/effects");
  });

  it("serves the motion and effects pages on staging, and on production once phase 3 ships", () => {
    expect(showsMotionPages("staging", { shippedPhase: 1 })).toBe(true);
    expect(showsMotionPages("production", { shippedPhase: 1 })).toBe(false);
    expect(showsMotionPages("production", { shippedPhase: 2 })).toBe(false);
    expect(showsMotionPages("production", { shippedPhase: 3 })).toBe(true);
  });

  it("hides Open Studio until phase 5, then links it to the Studio page", () => {
    expect(showsOpenStudio({ shippedPhase: 4 })).toBe(false);
    expect(showsOpenStudio({ shippedPhase: 5 })).toBe(true);
    const studio = headerNav({ shippedPhase: 5 }).find((link) => link.label === "Studio");
    expect(studio?.href).toBe(studioPath);
  });

  it("marks the section a path belongs to", () => {
    const nav = headerNav({ shippedPhase: 6 });
    expect(currentSection("/docs", nav)).toBe("/docs");
    expect(currentSection("/docs/installation", nav)).toBe("/docs");
    expect(currentSection("/docs/components", nav)).toBe("/docs/components");
    expect(currentSection("/blocks/hero-sections", nav)).toBe("/blocks");
    expect(currentSection("/", nav)).toBeUndefined();
    expect(currentSection("/docsx", nav)).toBeUndefined();
  });

  it("marks Motion on the preset gallery and pages, and Effects on every effects page", () => {
    for (const nav of [headerNav({ shippedPhase: 1 }, "staging"), headerNav({ shippedPhase: 3 })]) {
      expect(currentSection("/motion", nav)).toBe("/motion");
      expect(currentSection("/motion/fade-up", nav)).toBe("/motion");
      expect(currentSection("/effects", nav)).toBe("/effects");
      expect(currentSection("/effects/marquee", nav)).toBe("/effects");
      // The motion docs page stays under Docs.
      expect(currentSection("/docs/motion", nav)).toBe("/docs");
      expect(currentSection("/docs/components/button", nav)).toBe("/docs/components");
    }
  });

  it("links Looks to the looks showcase and marks it there, like Motion and Effects", () => {
    expect(showsLooksPage("staging", { shippedPhase: 1 })).toBe(true);
    expect(showsLooksPage("production", { shippedPhase: 2 })).toBe(false);
    expect(showsLooksPage("production", { shippedPhase: 3 })).toBe(true);
    const nav = headerNav({ shippedPhase: 3 });
    expect(nav.find((link) => link.label === "Looks")?.href).toBe("/looks");
    expect(currentSection("/looks", nav)).toBe("/looks");
    // The Looks docs page stays under Docs.
    expect(currentSection("/docs/looks", nav)).toBe("/docs");
  });

  it("links Icons to the icon browser and marks it on the illustrations and avatar pages too", () => {
    const nav = headerNav({ shippedPhase: 3 });
    expect(nav.find((link) => link.label === "Icons")?.href).toBe("/icons");
    expect(currentSection("/icons", nav)).toBe("/icons");
    expect(currentSection("/illustrations", nav)).toBe("/icons");
    expect(currentSection("/avatars", nav)).toBe("/icons");
    // The Icon packs docs page stays under Docs.
    expect(currentSection("/docs/icons", nav)).toBe("/docs");
  });

  it("shows the Preview chip until Kolam UI 1.0 ships with phase 4", () => {
    expect(showsPreviewChip({ shippedPhase: 1 })).toBe(true);
    expect(showsPreviewChip({ shippedPhase: 4 })).toBe(false);
  });

  it("applies a stored light or dark choice before the page paints", () => {
    expect(themeStorageKey).toBe("kolam-site-theme");
    const set = (stored: string | null) => {
      const attributes: Record<string, string> = {};
      const run = new Function("localStorage", "document", themeScript);
      run(
        { getItem: (key: string) => (key === themeStorageKey ? stored : null) },
        {
          documentElement: {
            setAttribute: (name: string, value: string) => {
              attributes[name] = value;
            },
          },
        },
      );
      return attributes["data-mode"];
    };
    expect(set("dark")).toBe("dark");
    expect(set("light")).toBe("light");
    expect(set(null)).toBeUndefined();
    expect(set("purple")).toBeUndefined();
  });
});
