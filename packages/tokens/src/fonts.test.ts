import { describe, expect, it } from "vitest";
import {
  curatedFont,
  curatedFonts,
  fontImports,
  fontPackage,
  fontPackages,
  fontPairings,
  fontStack,
  themeFonts,
  tokens,
} from "./index";

describe("font table", () => {
  it("self-hosts Geist and Geist Mono from their variable packages", () => {
    expect(fontPackage("Geist")).toMatchObject({
      family: "Geist",
      package: "@fontsource-variable/geist",
      imports: ["@fontsource-variable/geist"],
      variable: true,
    });
    expect(fontPackage("Geist Mono")).toMatchObject({
      family: "Geist Mono",
      package: "@fontsource-variable/geist-mono",
      imports: ["@fontsource-variable/geist-mono"],
      variable: true,
    });
  });

  it("covers the 40 curated fonts, each with its Fontsource package", () => {
    expect(fontPackages).toHaveLength(40);
    expect(new Set(fontPackages.map((f) => f.family)).size).toBe(40);
    for (const font of curatedFonts) {
      const prefix = font.variable ? "@fontsource-variable/" : "@fontsource/";
      expect(fontPackage(font.family)?.package, font.family).toBe(`${prefix}${font.id}`);
    }
    expect(Object.fromEntries(fontPackages.slice(0, 2).map((f) => [f.family, f.package]))).toEqual({
      Geist: "@fontsource-variable/geist",
      Inter: "@fontsource-variable/inter",
    });
    expect(fontPackage("Hind")?.package).toBe("@fontsource/hind");
    expect(fontPackage("IBM Plex Mono")?.package).toBe("@fontsource/ibm-plex-mono");
  });

  it("names 12 pairings whose fonts are all curated, Kolam first", () => {
    expect(fontPairings.map((p) => p.id)).toEqual([
      "kolam",
      "editorial",
      "plex",
      "source",
      "gazette",
      "newsroom",
      "grotesk",
      "product",
      "reader",
      "friendly",
      "devanagari",
      "tamil",
    ]);
    for (const pairing of fontPairings) {
      for (const id of [pairing.heading, pairing.body, pairing.code]) {
        expect(curatedFont(id), `${pairing.id}: ${id}`).toBeDefined();
      }
      expect(curatedFont(pairing.code)?.category, pairing.id).toBe("mono");
    }
    expect(curatedFonts.filter((f) => f.category === "mono" && !f.indic)).toHaveLength(7);
    expect(curatedFonts.filter((f) => f.indic)).toHaveLength(12);
  });

  it("loads each weight of the type scale for a family with no variable package", () => {
    expect(fontPackage("Hind")?.imports).toEqual([
      "@fontsource/hind/400.css",
      "@fontsource/hind/500.css",
      "@fontsource/hind/600.css",
      "@fontsource/hind/700.css",
    ]);
    expect(fontPackage("IBM Plex Mono")?.imports).toEqual([
      "@fontsource/ibm-plex-mono/400.css",
      "@fontsource/ibm-plex-mono/500.css",
    ]);
    for (const font of fontPackages) {
      expect(font.variable, font.family).toBe(font.package.startsWith("@fontsource-variable/"));
    }
  });

  it("knows no package for a family outside the table", () => {
    expect(fontPackage("Comic Sans MS")).toBeUndefined();
  });
});

describe("themeFonts", () => {
  it("lists each package once, body first, and the families no package covers", () => {
    const off = "off" as const;
    expect(themeFonts({ font: { sans: "Geist", mono: "Geist Mono" }, indic: off })).toEqual({
      packages: [fontPackage("Geist"), fontPackage("Geist Mono")],
      unknown: [],
    });
    expect(themeFonts({ font: { sans: "Inter", mono: "Inter" }, indic: off }).packages).toEqual([
      fontPackage("Inter"),
    ]);
    expect(themeFonts({ font: { sans: "Papyrus", mono: "JetBrains Mono" }, indic: off })).toEqual({
      packages: [fontPackage("JetBrains Mono")],
      unknown: ["Papyrus"],
    });
  });

  it("writes one @import per stylesheet", () => {
    expect(fontImports({ font: { sans: "Hind", mono: "Geist Mono" } })).toEqual([
      '@import "@fontsource/hind/400.css";',
      '@import "@fontsource/hind/500.css";',
      '@import "@fontsource/hind/600.css";',
      '@import "@fontsource/hind/700.css";',
      '@import "@fontsource-variable/geist-mono";',
      // Hind has Devanagari letters, so only the Tamil fallback is added.
      '@import "@fontsource-variable/noto-sans-tamil";',
    ]);
  });
});

describe("fontStack", () => {
  it("names the variable family, then the family, then the generic fallbacks", () => {
    expect(tokens.type.families.sans).toBe(
      '"Geist Variable", "Geist", "Noto Sans Devanagari Variable", "Noto Sans Tamil Variable", system-ui, sans-serif',
    );
    expect(tokens.type.families.mono).toBe(
      '"Geist Mono Variable", "Geist Mono", ui-monospace, monospace',
    );
    expect(fontStack("Geist", tokens.type.families.sans as string)).toBe(
      '"Geist Variable", "Geist", system-ui, sans-serif',
    );
    expect(fontStack("Inter", tokens.type.families.sans as string)).toBe(
      '"Inter Variable", "Inter", system-ui, sans-serif',
    );
    expect(fontStack("JetBrains Mono", tokens.type.families.mono as string)).toBe(
      '"JetBrains Mono Variable", "JetBrains Mono", ui-monospace, monospace',
    );
  });
});
