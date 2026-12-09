import { motionPresets } from "@kolamui/motion";
import { tokens } from "@kolamui/tokens";
import { describe, expect, it } from "vitest";
import { filterPresets, galleryPresets, playLength, presetFilters } from "./motion-gallery";
import { firstPresetHref, presetHref } from "./preset-page";

const presets = galleryPresets(motionPresets, tokens);
const timingOf = (name: string) => presets.find((preset) => preset.name === name)?.timing;

describe("US-MOT-06 the preset gallery's cards", () => {
  it("has a card for each of the 22 built-in presets, in the package's order", () => {
    expect(presets.map((preset) => preset.name)).toEqual(Object.keys(motionPresets));
    expect(presets).toHaveLength(22);
    for (const preset of presets) {
      expect(preset.description, preset.name).toMatch(/\.$/);
      expect(preset.timing, preset.name).not.toBe("");
    }
  });

  it("writes each timing from the motion tokens", () => {
    expect(timingOf("fade")).toBe("200ms · ease-enter");
    expect(timingOf("slide-in-right")).toBe("320ms · ease-enter");
    expect(timingOf("pop")).toBe("spring-bouncy · 400 / 18");
    expect(timingOf("flip-in")).toBe("320ms · perspective-near");
    expect(timingOf("fade-out")).toBe("150ms · ease-exit");
    expect(timingOf("slide-out")).toBe("240ms · ease-exit");
    expect(timingOf("stagger-list")).toBe("40ms stagger · ease-enter");
    expect(timingOf("collapse")).toBe("200ms · ease-standard");
    expect(timingOf("flip")).toBe("480ms · ease-standard");
    expect(timingOf("shake")).toBe("320ms");
    expect(timingOf("highlight")).toBe("480ms · accent-subtle");
    expect(timingOf("pulse-ring")).toBe("1.6s loop");
    expect(timingOf("shimmer")).toBe("1.6s loop · linear");
    expect(timingOf("trace")).toBe("480ms–1.2s · ease-in-out");
  });

  it("tags flip, flip-in and tilt-in as 3D, and only those", () => {
    expect(
      presets
        .filter((preset) => preset.depth)
        .map((preset) => preset.name)
        .sort(),
    ).toEqual(["flip", "flip-in", "tilt-in"]);
  });

  it("filters by All, Enter, Exit, Layout, Attention and Kolam", () => {
    expect(presetFilters.map((chip) => chip.label)).toEqual([
      "All",
      "Enter",
      "Exit",
      "Layout",
      "Attention",
      "Kolam",
    ]);
    const names = (filter: Parameters<typeof filterPresets>[1]) =>
      filterPresets(presets, filter).map((preset) => preset.name);
    expect(names("attention")).toEqual(["shake", "wiggle", "highlight", "pulse-ring", "shimmer"]);
    expect(names("exit")).toEqual(["fade-out", "scale-out", "slide-out"]);
    expect(names("all")).toHaveLength(22);
  });

  it("loops only pulse-ring and shimmer", () => {
    expect(presets.filter((preset) => preset.loops).map((preset) => preset.name)).toEqual([
      "pulse-ring",
      "shimmer",
    ]);
  });

  it("times one play of each preset on its scene from the motion tokens", () => {
    const length = (name: string) => {
      const preset = presets.find((entry) => entry.name === name);
      if (!preset) throw new Error(name);
      return playLength(preset, tokens);
    };
    expect(length("fade")).toBe(200);
    expect(length("fade-out")).toBe(150);
    expect(length("pop")).toBe(600);
    expect(length("stagger-list")).toBe(360);
    expect(length("trace")).toBe(1200);
    expect(length("pulse-ring")).toBe(1600);
    for (const preset of presets)
      expect(playLength(preset, tokens), preset.name).toBeGreaterThan(0);
  });

  it("opens each preset's page, and the playground on fade-up", () => {
    expect(presetHref("wiggle")).toBe("/motion/wiggle");
    expect(firstPresetHref).toBe("/motion/fade-up");
  });

  it("fails loudly for a preset it has no words for", () => {
    expect(() =>
      galleryPresets({ ...motionPresets, "drop-in": { group: "enter", engine: "css" } }, tokens),
    ).toThrow(/drop-in/);
  });
});
