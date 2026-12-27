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
      group: "Movement",
      control: "select",
      default: "normal",
      options: [
        { value: "slow", label: "Slow" },
        { value: "normal", label: "Normal" },
      ],
    },
    { prop: "reverse", label: "Reverse", group: "Movement", control: "toggle", default: false },
    {
      prop: "glow",
      label: "Glow colour",
      group: "Colour",
      control: "color-token",
      default: "accent",
      options: [
        { value: "accent", label: "Accent" },
        { value: "chart-1", label: "Chart 1" },
      ],
    },
  ],
  presets: [
    { name: "procession", label: "Procession", values: {} },
    { name: "slow-train", label: "Slow train", values: { speed: "slow" } },
  ],
};

const number = { control: "slider", default: 16, min: 0, max: 96, step: 4, group: "Text" };
/** The four controls of a background's quiet zone. */
const quietZone = [
  {
    prop: "quietZone",
    label: "Quiet zone",
    group: "Text",
    control: "select",
    default: "soft",
    options: [
      { value: "soft", label: "Soft" },
      { value: "clear", label: "Clear" },
      { value: "off", label: "Off" },
    ],
  },
  { ...number, prop: "quietPadding", label: "Quiet padding" },
  { ...number, prop: "quietFeather", label: "Quiet feather" },
  {
    prop: "quietShape",
    label: "Quiet shape",
    group: "Text",
    control: "select",
    default: "ellipse",
    options: [
      { value: "ellipse", label: "Ellipse" },
      { value: "box", label: "Box" },
    ],
  },
];

describe("motion-library meta", () => {
  it("accepts a family, tags, a reduced-motion form, controls and presets", () => {
    expect(motionLibraryMeta.safeParse(meta).success).toBe(true);
  });

  it("needs every field", () => {
    for (const field of ["family", "tags", "reducedMotion", "controls", "presets"]) {
      const { [field]: _left, ...rest } = meta as Record<string, unknown>;
      expect(motionLibraryMeta.safeParse(rest).success, field).toBe(false);
    }
  });

  it("accepts the navigation, showpieces and controls families", () => {
    for (const family of ["navigation", "showpieces", "controls"])
      expect(motionLibraryMeta.safeParse({ ...meta, family }).success, family).toBe(true);
  });

  it("needs a group on a background, and only there", () => {
    const background = {
      ...meta,
      family: "backgrounds",
      controls: [...meta.controls, ...quietZone],
      drawsMoments: true,
    };
    expect(motionLibraryMeta.safeParse(background).error?.issues[0]?.message).toBe(
      "A background needs a group: dots-grids, light-colour, shaders, kolam-originals.",
    );
    for (const group of ["dots-grids", "light-colour", "shaders", "kolam-originals"])
      expect(motionLibraryMeta.safeParse({ ...background, group }).success, group).toBe(true);
    expect(motionLibraryMeta.safeParse({ ...background, group: "snow" }).success).toBe(false);
    expect(
      motionLibraryMeta.safeParse({ ...meta, group: "shaders" }).error?.issues[0]?.message,
    ).toBe("Only backgrounds have a group.");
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
    expect(isMotionLibraryMeta({ presets: [] })).toBe(true);
    expect(isMotionLibraryMeta({ category: "forms" })).toBe(false);
    expect(isMotionLibraryMeta(undefined)).toBe(false);
  });
});

describe("US-MOT-48 named presets and grouped controls in the schema", () => {
  const withPresets = (presets: unknown) =>
    motionLibraryMeta.safeParse({ ...meta, presets }).error?.issues.map((issue) => issue.message);

  it("lets a control say which group it sits in", () => {
    expect(effectControl.parse({ ...meta.controls[0], group: "Movement" }).group).toBe("Movement");
    expect(effectControl.safeParse({ ...meta.controls[0], group: "" }).success).toBe(false);
  });

  it("takes presets whose first one is the defaults", () => {
    expect(withPresets(meta.presets)).toBeUndefined();
    const none = ["Give it a preset: the first is the item's defaults."];
    expect(withPresets([])).toEqual(none);
    expect(withPresets(undefined)).toEqual(none);
    // An item with nothing to adjust has no presets.
    const { presets: _presets, ...rest } = meta;
    expect(motionLibraryMeta.safeParse({ ...rest, controls: [] }).success).toBe(true);
    expect(withPresets([{ name: "slow", label: "Slow", values: { speed: "slow" } }])).toEqual([
      "preset slow: the first preset is the item's defaults, so speed can't change.",
    ]);
  });

  it("refuses a value no control can show, a raw colour and a name used twice", () => {
    const first = { name: "first", label: "First", values: {} };
    expect(
      withPresets([
        first,
        { name: "first", label: "Again", values: { speed: "turbo", spin: true } },
        { name: "hot", label: "Hot", values: { glow: "#ff6600", reverse: "yes" } },
      ]),
    ).toEqual([
      "preset first: there is more than one.",
      'preset first: speed can\'t be "turbo".',
      "preset first: spin has no control.",
      'preset hot: glow can\'t be "#ff6600".',
      'preset hot: reverse can\'t be "yes".',
    ]);
  });

  it("never lets a preset be named playground, which is each item's full-width page", () => {
    expect(withPresets([{ name: "playground", label: "Playground", values: {} }])).toEqual([
      "No preset can be named playground.",
    ]);
  });
});

describe("US-MOT-43 the rules every motion-library item keeps", () => {
  const messages = (value: unknown) =>
    motionLibraryMeta.safeParse(value).error?.issues.map((issue) => issue.message) ?? [];
  const background = {
    ...meta,
    family: "backgrounds",
    group: "dots-grids",
    controls: [...meta.controls, ...quietZone],
    drawsMoments: true,
  };

  it("needs a group for every control", () => {
    const { group: _group, ...alone } = meta.controls[1] as Record<string, unknown>;
    expect(messages({ ...meta, controls: [meta.controls[0], alone] })).toEqual([
      'reverse needs a group, such as "Movement", for its heading.',
    ]);
  });

  it("needs the four quiet zone controls on a background, with soft and clear to pick from", () => {
    expect(messages(background)).toEqual([]);
    expect(messages({ ...background, controls: meta.controls })).toEqual([
      "A background needs a quiet zone for its text, so add controls for quietZone, quietPadding, quietFeather, quietShape.",
    ]);
    expect(messages({ ...background, controls: background.controls.slice(0, -1) })).toEqual([
      "A background needs a quiet zone for its text, so add controls for quietShape.",
    ]);
    const softOnly = {
      ...quietZone[0],
      options: [
        { value: "soft", label: "Soft" },
        { value: "off", label: "Off" },
      ],
    };
    expect(
      messages({ ...background, controls: [...meta.controls, softOnly, ...quietZone.slice(1)] }),
    ).toEqual(["quietZone: offer at least soft and clear."]);
  });

  it("needs a background to draw any moment at any size", () => {
    const { drawsMoments: _draws, ...still } = background;
    expect(messages(still)).toEqual([
      "A background must be able to draw any moment at any size. Set drawsMoments to true once it can.",
    ]);
  });
});
