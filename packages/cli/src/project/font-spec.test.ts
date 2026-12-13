import { describe, expect, it } from "vitest";
import { describeFonts, findFont, parseFontSpec } from "./font-spec";

describe("US-TOK-26 font=<heading>/<body>/<code>", () => {
  it("reads three curated fonts by Fontsource id or family name", () => {
    expect(parseFontSpec("fraunces/inter/jetbrains-mono", "font")).toEqual({
      heading: "Fraunces",
      sans: "Inter",
      mono: "JetBrains Mono",
    });
    expect(parseFontSpec("Source Serif 4/IBM Plex Sans/fira code", "font")).toEqual({
      heading: "Source Serif 4",
      sans: "IBM Plex Sans",
      mono: "Fira Code",
    });
    expect(findFont("JETBRAINS MONO")?.id).toBe("jetbrains-mono");
  });

  it("reads a Google Fonts family outside the curated fonts by id or family name", () => {
    expect(parseFontSpec("playfair-display/rajdhani/-", "font")).toEqual({
      heading: "Playfair Display",
      sans: "Rajdhani",
    });
    expect(findFont("roboto slab")).toEqual({ id: "roboto-slab", family: "Roboto Slab" });
  });

  it("keeps a role given as -", () => {
    expect(parseFontSpec("fraunces/-/-", "font")).toEqual({ heading: "Fraunces" });
    expect(parseFontSpec("-/-/geist-mono", "--font")).toEqual({ mono: "Geist Mono" });
  });

  it("refuses a font with no Fontsource package, naming it", () => {
    expect(() => parseFontSpec("papyrus/inter/-", "font")).toThrow(
      "No Fontsource package for papyrus. Pick another font or self-host it by hand.",
    );
  });

  it("refuses anything but three roles, and three dashes", () => {
    expect(() => parseFontSpec("fraunces/inter", "--font")).toThrow(
      "--font takes three fonts as <heading>/<body>/<code>",
    );
    expect(() => parseFontSpec("fraunces//inter", "font")).toThrow("three fonts");
    expect(() => parseFontSpec("-/-/-", "font")).toThrow("Name at least one font in font");
  });

  it("says what changed in plain words", () => {
    expect(describeFonts({ heading: "Fraunces", sans: "Inter", mono: "JetBrains Mono" })).toBe(
      "Fraunces for headings, Inter for body and JetBrains Mono for code",
    );
    expect(describeFonts({ heading: "Fraunces" })).toBe("Fraunces for headings");
  });
});
