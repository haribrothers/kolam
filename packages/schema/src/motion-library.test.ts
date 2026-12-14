import { describe, expect, it } from "vitest";
import { effectControl, isMotionLibraryMeta, motionLibraryMeta } from "./index";

const meta = {
  family: "carousels",
  tags: [],
  reducedMotion: "It doesn't move.",
  controls: [
    {
      prop: "speed",
      label: "Speed",
      control: "select",
      default: "normal",
      options: [
        { value: "slow", label: "Slow" },
        { value: "normal", label: "Normal" },
      ],
    },
    { prop: "reverse", label: "Reverse", control: "toggle", default: false },
    {
      prop: "glow",
      label: "Glow colour",
      control: "color-token",
      default: "accent",
      options: [
        { value: "accent", label: "Accent" },
        { value: "chart-1", label: "Chart 1" },
      ],
    },
  ],
};

describe("motion-library meta", () => {
  it("accepts a family, tags, a reduced-motion form and controls", () => {
    expect(motionLibraryMeta.safeParse(meta).success).toBe(true);
  });

  it("needs every field", () => {
    for (const field of ["family", "tags", "reducedMotion", "controls"]) {
      const { [field]: _left, ...rest } = meta as Record<string, unknown>;
      expect(motionLibraryMeta.safeParse(rest).success, field).toBe(false);
    }
  });

  it("refuses a raw colour in a colour control", () => {
    const hex = {
      ...meta,
      controls: [
        {
          prop: "glow",
          label: "Glow colour",
          control: "color-token",
          default: "#ff6600",
          options: [{ value: "#ff6600", label: "Orange" }],
        },
      ],
    };
    expect(motionLibraryMeta.safeParse(hex).success).toBe(false);
  });

  it("refuses a slider default outside its range and a select default outside its options", () => {
    expect(
      effectControl.safeParse({
        prop: "size",
        label: "Size",
        control: "slider",
        default: 120,
        min: 30,
        max: 90,
        step: 1,
      }).success,
    ).toBe(false);
    expect(effectControl.safeParse({ ...meta.controls[0], default: "fast" }).success).toBe(false);
  });

  it("refuses two controls for one prop", () => {
    const twice = { ...meta, controls: [meta.controls[1], meta.controls[1]] };
    expect(motionLibraryMeta.safeParse(twice).success).toBe(false);
  });

  it("marks an item by its family, reduced-motion form or controls", () => {
    expect(isMotionLibraryMeta({ family: "text" })).toBe(true);
    expect(isMotionLibraryMeta({ controls: [] })).toBe(true);
    expect(isMotionLibraryMeta({ category: "forms" })).toBe(false);
    expect(isMotionLibraryMeta(undefined)).toBe(false);
  });
});
