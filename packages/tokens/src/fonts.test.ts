import { describe, expect, it } from "vitest";
import { fontImports, fontPackage, fontPackages, fontStack, themeFonts, tokens } from "./index";

describe("font table", () => {
  it("self-hosts Geist and Geist Mono from their variable packages", () => {
    expect(fontPackage("Geist")).toEqual({
      family: "Geist",
      package: "@fontsource-variable/geist",
      imports: ["@fontsource-variable/geist"],
      variable: true,
    });
    expect(fontPackage("Geist Mono")).toEqual({
      family: "Geist Mono",
      package: "@fontsource-variable/geist-mono",
      imports: ["@fontsource-variable/geist-mono"],
      variable: true,
    });
  });

  it("covers every body, heading and code font a theme can pick", () => {
    expect(Object.fromEntries(fontPackages.map((f) => [f.family, f.package]))).toEqual({
      Geist: "@fontsource-variable/geist",
      "Geist Mono": "@fontsource-variable/geist-mono",
      Inter: "@fontsource-variable/inter",
      "IBM Plex Sans": "@fontsource-variable/ibm-plex-sans",
      "DM Sans": "@fontsource-variable/dm-sans",
      Hind: "@fontsource/hind",
      Fraunces: "@fontsource-variable/fraunces",
      "Source Serif 4": "@fontsource-variable/source-serif-4",
      "JetBrains Mono": "@fontsource-variable/jetbrains-mono",
      "IBM Plex Mono": "@fontsource/ibm-plex-mono",
    });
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
    expect(themeFonts({ font: { sans: "Geist", mono: "Geist Mono" } })).toEqual({
      packages: [fontPackage("Geist"), fontPackage("Geist Mono")],
      unknown: [],
    });
    expect(themeFonts({ font: { sans: "Inter", mono: "Inter" } }).packages).toEqual([
      fontPackage("Inter"),
    ]);
    expect(themeFonts({ font: { sans: "Papyrus", mono: "JetBrains Mono" } })).toEqual({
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
    ]);
  });
});

describe("fontStack", () => {
  it("names the variable family, then the family, then the generic fallbacks", () => {
    expect(tokens.type.families.sans).toBe('"Geist Variable", "Geist", system-ui, sans-serif');
    expect(tokens.type.families.mono).toBe(
      '"Geist Mono Variable", "Geist Mono", ui-monospace, monospace',
    );
    expect(fontStack("Geist", tokens.type.families.sans as string)).toBe(tokens.type.families.sans);
    expect(fontStack("Inter", tokens.type.families.sans as string)).toBe(
      '"Inter Variable", "Inter", system-ui, sans-serif',
    );
    expect(fontStack("JetBrains Mono", tokens.type.families.mono as string)).toBe(
      '"JetBrains Mono Variable", "JetBrains Mono", ui-monospace, monospace',
    );
  });
});
