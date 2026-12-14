import { describe, expect, it } from "vitest";
import { curatedFonts, curatedFontsFor, fontPackage } from "./index";

describe("US-THM-10 Studio's font lists", () => {
  it("offer the same 40 curated fonts as the Type page and the CLI, each role its own kind", () => {
    const heading = curatedFontsFor("heading");
    const body = curatedFontsFor("body");
    const code = curatedFontsFor("code");
    const offered = new Set([...heading, ...body, ...code].map((font) => font.id));
    expect(offered.size).toBe(40);
    expect([...offered].sort()).toEqual(curatedFonts.map((font) => font.id).sort());
    expect(code.every((font) => font.category === "mono")).toBe(true);
    expect(body.some((font) => font.category === "mono" || font.headingOnly)).toBe(false);
    expect(heading.filter((font) => font.headingOnly).length).toBeGreaterThan(0);
  });

  it("list the body fonts the editor names first, with their notes", () => {
    const body = curatedFontsFor("body").map((font) => [font.family, font.note]);
    expect(body).toEqual(
      expect.arrayContaining([
        ["Geist", "Kolam default · clean, neutral"],
        ["Inter", "Very readable at small sizes"],
        ["IBM Plex Sans", "A little technical, wide"],
        ["DM Sans", "Rounded and friendly"],
      ]),
    );
    expect(body.map(([family]) => family)).toContain("Hind");
  });

  it("can install every font they offer", () => {
    for (const font of curatedFonts) expect(fontPackage(font.family)).toBeDefined();
  });
});
