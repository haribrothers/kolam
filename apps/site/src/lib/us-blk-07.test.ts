import { describe, expect, it } from "vitest";
import {
  readTokensMessage,
  shownMode,
  storedThemeOption,
  themeOptionValue,
  tokensMessage,
} from "./block-preview-theme.ts";
import { blockThemeCss, blockThemeOptions } from "./block-themes.ts";

describe("US-BLK-07 Change the preview theme", () => {
  it("lists every free theme in light and dark, and High contrast once", () => {
    expect(blockThemeOptions.map((option) => option.label)).toEqual([
      "Kolam Light",
      "Kolam Dark",
      "Neutral Light",
      "Neutral Dark",
      "Turmeric Light",
      "Turmeric Dark",
      "Peacock Light",
      "Peacock Dark",
      "Neel Light",
      "Neel Dark",
      "High contrast",
    ]);
    for (const { label, swatch } of blockThemeOptions) {
      expect(swatch, label).toHaveLength(2);
      for (const colour of swatch) expect(colour, label).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it("reads a stored choice, and falls back for a light-only or unknown theme", () => {
    const value = (theme: string, mode: "light" | "dark") => {
      const option = storedThemeOption(blockThemeOptions, { theme, mode });
      return option && themeOptionValue(option);
    };
    expect(value("indigo", "dark")).toBe("indigo:dark");
    expect(value("high-contrast", "dark")).toBe("high-contrast:light");
    expect(value("midnight", "dark")).toBe("kolam:light");
  });

  it("keeps a block without a dark version light", () => {
    expect(shownMode("dark", false)).toBe("light");
    expect(shownMode("dark", true)).toBe("dark");
    expect(shownMode("light", false)).toBe("light");
  });

  it("sends a whole theme: light on the root, dark under data-mode, and the mode", () => {
    for (const { theme, mode } of blockThemeOptions) {
      const { type, css } = tokensMessage(blockThemeCss[theme] ?? "", mode);
      expect(type).toBe("kolam:tokens");
      expect(css).toMatch(/^:root, \[data-mode="light"\] \{\n {2}--/);
      expect(css).toContain('\n[data-mode="dark"] {\n  --background:');
      expect(css).toContain(`:root { color-scheme: ${mode}; }`);
      expect(css).not.toContain("data-theme");
      // Every brace closes: nothing was cut short.
      expect(css.split("{").length, theme).toBe(css.split("}").length);
    }
  });

  it("takes tokens only from the page around it, on the site's origin, in the exact shape", () => {
    const page = {};
    const parent = { source: page, origin: "https://kolamui.com" };
    const read = (data: unknown, source: unknown = page, origin = parent.origin) =>
      readTokensMessage({ data, origin, source } as MessageEvent, parent);
    const message = { type: "kolam:tokens", css: ":root{}" };
    expect(read(message)).toBe(":root{}");
    expect(read(message, {})).toBeUndefined();
    expect(read(message, page, "https://example.com")).toBeUndefined();
    expect(read(message, page, "null")).toBeUndefined();
    expect(read({ ...message, type: "kolam:other" })).toBeUndefined();
    expect(read({ ...message, extra: 1 })).toBeUndefined();
    expect(read({ type: "kolam:tokens" })).toBeUndefined();
    expect(read({ type: "kolam:tokens", css: 1 })).toBeUndefined();
    expect(read({ type: "kolam:tokens", css: "x".repeat(100_001) })).toBeUndefined();
    expect(read("kolam:tokens")).toBeUndefined();
    expect(read(null)).toBeUndefined();
  });
});
