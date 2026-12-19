import { describe, expect, it } from "vitest";
import type { PlaygroundControl } from "@/lib/live-playground/controls";
import { playgroundVariants, variantControls } from "@/lib/live-playground/variants";

const control = (prop: string): PlaygroundControl => ({
  prop,
  label: prop,
  control: "slider",
  min: 0,
  max: 1,
  step: 0.1,
  default: 0,
});
const controls = ["scale", "markHeight", "lean", "characters", "roundness", "tones"].map(control);
const shown = (values: Parameters<typeof variantControls>[2]) =>
  variantControls(playgroundVariants["pulli-relief"], controls, values).map(({ prop }) => prop);

describe("US-MOT-71 the playground of pulli-relief", () => {
  it("offers the controls of one mark or shading only while that one is picked", () => {
    expect(shown({ mark: "pulli", shading: "none" })).toEqual(["scale"]);
    expect(shown({ mark: "slat", shading: "none" })).toEqual([
      "scale",
      "markHeight",
      "lean",
      "roundness",
    ]);
    expect(shown({ mark: "glyph", shading: "dots" })).toEqual(["scale", "characters", "tones"]);
  });

  it("has a preset to start each surface from", () => {
    expect(Object.keys(playgroundVariants["pulli-relief"]?.presets ?? {})).toEqual([
      "cloth",
      "sea",
      "pond",
      "cloud",
      "flat",
    ]);
  });
});
