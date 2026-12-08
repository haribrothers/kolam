import { describe, expect, expectTypeOf, it } from "vitest";
import type { BuiltInMotionPreset, MotionPreset } from "./index";
import { motionPresets } from "./presets";
import { traceDuration } from "./trace";

const builtIn = [
  "fade",
  "fade-up",
  "slide-in-right",
  "scale-in",
  "pop",
  "blur-in",
  "fade-out",
  "scale-out",
  "slide-out",
  "stagger-list",
  "collapse",
  "flip",
  "shake",
  "pulse-ring",
  "shimmer",
  "trace",
] as const;

describe("US-MOT-05", () => {
  it("has the built-in presets, each in its group", () => {
    expect(Object.keys(motionPresets).sort()).toEqual([...builtIn].sort());
    const groups = Object.fromEntries(Object.entries(motionPresets).map(([n, i]) => [n, i.group]));
    expect(groups).toEqual({
      fade: "enter",
      "fade-up": "enter",
      "slide-in-right": "enter",
      "scale-in": "enter",
      pop: "enter",
      "blur-in": "enter",
      "fade-out": "exit",
      "scale-out": "exit",
      "slide-out": "exit",
      "stagger-list": "layout",
      collapse: "layout",
      flip: "layout",
      shake: "attention",
      "pulse-ring": "attention",
      shimmer: "attention",
      trace: "kolam",
    });
  });

  it("runs every preset in CSS except pop and flip, which Motion runs", () => {
    const engines = Object.entries(motionPresets);
    expect(engines.filter(([, i]) => i.engine === "javascript").map(([n]) => n)).toEqual([
      "pop",
      "flip",
    ]);
    expect(engines.filter(([, i]) => i.engine === "css")).toHaveLength(14);
  });

  it("gives loops a still final frame and every other preset a fade with reduced motion", () => {
    for (const [name, info] of Object.entries(motionPresets)) {
      expect(info.reduced, name).toBe(
        name === "shimmer" || name === "pulse-ring" ? "final-frame" : "fade",
      );
    }
  });

  it("offers the built-in names, and only those, to preset", () => {
    expectTypeOf<BuiltInMotionPreset>().toEqualTypeOf<(typeof builtIn)[number]>();
    expectTypeOf<"trace">().toExtend<MotionPreset>();
    expectTypeOf<"wobble">().not.toExtend<MotionPreset>();
  });

  it("times trace by the line's length, from --duration-slower to --duration-trace", () => {
    expect(traceDuration(100, 480, 1200)).toBe(480);
    expect(traceDuration(800, 480, 1200)).toBe(800);
    expect(traceDuration(5000, 480, 1200)).toBe(1200);
  });
});
