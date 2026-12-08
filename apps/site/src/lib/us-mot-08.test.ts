import { motionPresets } from "@kolamui/motion";
import { tokens } from "@kolamui/tokens";
import { describe, expect, it } from "vitest";
import { galleryPresets } from "./motion-gallery";
import {
  copiedCode,
  cssCode,
  defaultSettings,
  type PlaygroundSettings,
  playgroundPreset,
  reactCode,
} from "./motion-playground";

const presets = galleryPresets(motionPresets, tokens).map((preset) =>
  playgroundPreset(preset, tokens),
);
const start = (name: string): PlaygroundSettings => {
  const found = presets.find((item) => item.name === name);
  if (!found) throw new Error(name);
  return defaultSettings(found);
};

describe("US-MOT-08 the playground's code", () => {
  it("writes fade-up at 320 ms with enter as JSX and as CSS", () => {
    const settings = { ...start("fade-up"), duration: 320 };
    expect(reactCode(settings)).toBe(
      [
        'import { Motion } from "@kolamui/motion"',
        "",
        '<Motion preset="fade-up" duration={320}>',
        '  <Toast title="Theme published" />',
        "</Motion>",
      ].join("\n"),
    );
    expect(cssCode(settings, tokens)).toBe(
      ".toast { animation: k-fade-up 320ms var(--ease-enter); }",
    );
  });

  it("leaves out duration and ease while they are the preset's own, and writes the token", () => {
    const settings = start("fade-up");
    expect(reactCode(settings)).toContain('<Motion preset="fade-up">');
    expect(cssCode(settings, tokens)).toBe(
      ".toast { animation: k-fade-up var(--duration-base) var(--ease-enter); }",
    );
    // An exit is a quarter quicker than the enter it matches.
    expect(cssCode(start("fade-out"), tokens)).toBe(
      ".toast { animation: k-fade-out calc(var(--duration-base) * 0.75) var(--ease-exit); }",
    );
  });

  it('writes ease="standard" as var(--ease-standard) and "linear" as linear', () => {
    const standard = { ...start("fade-up"), ease: "standard" as const };
    expect(reactCode(standard)).toContain('<Motion preset="fade-up" ease="standard">');
    expect(cssCode(standard, tokens)).toContain("var(--ease-standard)");
    const linear = { ...start("fade-up"), ease: "linear" as const };
    expect(reactCode(linear)).toContain('ease="linear"');
    expect(cssCode(linear, tokens)).toBe(
      ".toast { animation: k-fade-up var(--duration-base) linear; }",
    );
  });

  it("names the selected preset in both blocks", () => {
    for (const preset of presets) {
      const settings = defaultSettings(preset);
      expect(reactCode(settings), preset.name).toContain(`preset="${preset.name}"`);
      expect(cssCode(settings, tokens), preset.name).toContain(preset.name);
    }
  });

  it("writes the side slide-in enters from, only once it differs", () => {
    const slideIn = start("slide-in");
    expect(reactCode(slideIn)).toContain('<Motion preset="slide-in">');
    const top = { ...slideIn, side: "top" as const };
    expect(reactCode(top)).toContain('<Motion preset="slide-in" from="top">');
    expect(cssCode(top, tokens)).toContain("--k-from-y: -100%;");
    const slideOut = { ...start("slide-out"), side: "bottom" as const };
    expect(reactCode(slideOut)).toContain('<Motion preset="slide-out" to="bottom">');
  });

  it("writes a list for stagger-list and the logo for trace", () => {
    expect(reactCode(start("stagger-list"))).toContain("<Row key={row.id} {...row} />");
    expect(cssCode(start("stagger-list"), tokens)).toContain("var(--stagger)");
    expect(reactCode(start("trace"))).toContain("<KolamLogo />");
    expect(cssCode(start("trace"), tokens)).toContain("k-trace var(--duration-trace)");
  });

  it("says a JavaScript preset has no CSS-only form", () => {
    expect(cssCode(start("pop"), tokens)).toMatch(/^\/\* pop is a spring/);
    expect(cssCode(start("flip"), tokens)).toMatch(/^\/\* flip turns with Motion/);
  });

  it("copies both blocks", () => {
    const settings = { ...start("fade-up"), duration: 320 };
    expect(copiedCode(settings, tokens)).toBe(
      `${reactCode(settings)}\n\n${cssCode(settings, tokens)}\n`,
    );
  });
});
