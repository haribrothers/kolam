import { describe, expect, it } from "vitest";
import { accentRamp, contrastRatio, hexToOklch, inSrgb, oklchToHex, tintedFamily } from "./index";

describe("OKLCH", () => {
  it("round-trips sRGB colours", () => {
    for (const hex of ["#000000", "#FFFFFF", "#E0502A", "#1F8F8C", "#4F5BD5", "#E8A317"]) {
      expect(oklchToHex(hexToOklch(hex))).toBe(hex);
    }
  });

  it("knows white and a saturated colour", () => {
    expect(hexToOklch("#FFFFFF").l).toBeCloseTo(1, 4);
    expect(hexToOklch("#FFFFFF").c).toBeCloseTo(0, 4);
    expect(hexToOklch("#E0502A").c).toBeGreaterThan(0.15);
  });

  it("lowers chroma, never lightness, to fit sRGB", () => {
    const wild = { l: 0.7, c: 0.5, h: 150 };
    expect(inSrgb(wild)).toBe(false);
    const fitted = hexToOklch(oklchToHex(wild));
    expect(fitted.l).toBeCloseTo(0.7, 2);
    expect(fitted.c).toBeLessThan(0.5);
  });
});

describe("contrast", () => {
  it("computes WCAG ratios", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
    expect(contrastRatio("#777777", "#777777")).toBe(1);
    expect(contrastRatio("transparent", "#FFFFFF")).toBeNull();
  });
});

describe("ramps", () => {
  const reference = { "50": "#FDF1EC", "500": "#E0502A", "900": "#5C1E0E" };

  it("puts the seed at 500 and keeps each step's lightness", () => {
    const ramp = accentRamp("#1F8F8C", reference);
    expect(ramp["500"]).toBe("#1F8F8C");
    for (const step of ["50", "900"]) {
      expect(hexToOklch(ramp[step] as string).l).toBeCloseTo(
        hexToOklch(reference[step as "50"]).l,
        2,
      );
      expect(Math.abs(hexToOklch(ramp[step] as string).h - hexToOklch("#1F8F8C").h)).toBeLessThan(
        10,
      );
    }
  });

  it("returns the reference when the seed is its anchor", () => {
    expect(accentRamp("#E0502A", reference)).toEqual(reference);
  });

  it("tints a neutral family with a hue and chroma per step", () => {
    const stone = { "0": "#FFFFFF", "500": "#77756F", "1000": "#000000" };
    const slate = tintedFamily(stone, 257, (step) => (step === "0" ? 0 : 0.018));
    expect(slate["0"]).toBe("#FFFFFF");
    expect(hexToOklch(slate["500"] as string).l).toBeCloseTo(hexToOklch("#77756F").l, 2);
  });
});
