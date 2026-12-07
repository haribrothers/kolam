import { describe, expect, it } from "vitest";
import { themeScript, themeStorageKey } from "../components/site/theme-script";
import {
  currentSection,
  headerNav,
  showsOpenStudio,
  showsPreviewChip,
  studioPath,
} from "./site-nav";

const labels = (shippedPhase: number) =>
  headerNav({ shippedPhase: shippedPhase as never }).map((link) => link.label);

describe("US-SITE-07 site header and theme toggle", () => {
  it("lists every section once all their phases have shipped", () => {
    expect(labels(6)).toEqual([
      "Docs",
      "Components",
      "Blocks",
      "Templates",
      "Themes",
      "Studio",
      "Pricing",
    ]);
  });

  it("hides Blocks and Templates until phase 4, Studio until 5 and Pricing until 6", () => {
    expect(labels(1)).toEqual(["Docs", "Components", "Themes"]);
    expect(labels(3)).toEqual(["Docs", "Components", "Themes"]);
    expect(labels(4)).toEqual(["Docs", "Components", "Blocks", "Templates", "Themes"]);
    expect(labels(5)).toContain("Studio");
    expect(labels(5)).not.toContain("Pricing");
    expect(labels(6)).toContain("Pricing");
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
