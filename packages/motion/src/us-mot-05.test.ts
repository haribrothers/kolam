import { describe, expect, expectTypeOf, it } from "vitest";
import type { BuiltInMotionPreset, MotionPreset } from "./index";
import { motionPresets } from "./presets";
import { traceDuration } from "./trace";

const builtIn = [
  "fade",
  "fade-up",
  "slide-in-right",
  "slide-in",
  "scale-in",
  "pop",
  "blur-in",
  "reveal",
  "flip-in",
  "tilt-in",
  "fade-out",
  "scale-out",
  "slide-out",
  "stagger-list",
  "collapse",
  "flip",
  "shake",
  "wiggle",
  "highlight",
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
      "slide-in": "enter",
      "scale-in": "enter",
      pop: "enter",
      "blur-in": "enter",
      reveal: "enter",
      "flip-in": "enter",
      "tilt-in": "enter",
      "fade-out": "exit",
      "scale-out": "exit",
      "slide-out": "exit",
      "stagger-list": "layout",
      collapse: "layout",
      flip: "layout",
      shake: "attention",
      wiggle: "attention",
      highlight: "attention",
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
    expect(engines.filter(([, i]) => i.engine === "css")).toHaveLength(20);
  });

  it("gives loops a still final frame, shake and wiggle nothing, highlight its colour and every other preset a fade with reduced motion", () => {
    const special: Record<string, string> = {
      shimmer: "final-frame",
      "pulse-ring": "final-frame",
      shake: "nothing",
      wiggle: "nothing",
      highlight: "colour",
    };
    for (const [name, info] of Object.entries(motionPresets)) {
      expect(info.reduced, name).toBe(special[name] ?? "fade");
    }
  });

  it("offers the 22 built-in names, and only those, to preset", () => {
    expect(builtIn).toHaveLength(22);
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
