import type { EffectPreset } from "@kolamui/schema";
import { describe, expect, it } from "vitest";
import { effectCodeSource } from "./effect-samples";
import { playgroundCode } from "./live-playground/code";
import { parseColour } from "./live-playground/colour";
import {
  type ControlValues,
  type PlaygroundControl,
  parseValue,
  queryFor,
  valuesFromQuery,
} from "./live-playground/controls";
import { matchPreset, presetBase, presetNamed, presetValues } from "./live-playground/presets";

const controls: PlaygroundControl[] = [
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
];
const glow = controls[2] as PlaygroundControl;
const presets: EffectPreset[] = [
  { name: "lamp", label: "Lamp", values: {} },
  { name: "ember", label: "Ember", values: { speed: "slow", glow: "chart-1" } },
];
const source = effectCodeSource(
  "glow-card",
  controls.map(({ prop }) => ({ name: prop, default: "x" })),
);
const ember = presetNamed(presets, "ember");

describe("US-MOT-48 Start from a named preset and grouped controls in any playground", () => {
  it("starts from the first preset, and for a name the item doesn't have", () => {
    expect(presetNamed(presets, null)?.name).toBe("lamp");
    expect(presetNamed(presets, "inferno")?.name).toBe("lamp");
    expect(presetNamed([], "inferno")).toBeUndefined();
  });

  it("names the preset the values match, and none once one differs", () => {
    const values = presetValues(controls, ember);
    expect(values).toEqual({ speed: "slow", reverse: false, glow: "chart-1" });
    expect(matchPreset(controls, presets, values)?.name).toBe("ember");
    const own = { ...values, reverse: true };
    expect(matchPreset(controls, presets, own)).toBeUndefined();
    expect(matchPreset(controls, presets, { ...own, reverse: false })?.name).toBe("ember");
  });

  it("writes the preset's name with only the props that differ from it, and nothing for the first", () => {
    const write = (values: ControlValues, preset: EffectPreset | undefined) =>
      playgroundCode(source, controls, values, presetBase(controls, presets, preset));
    const values = presetValues(controls, ember);
    expect(write(values, ember)).toContain('<GlowCard preset="ember">');
    // Back at the item's own default: that differs from the preset, so it is written.
    expect(write({ ...values, speed: "normal", reverse: true }, ember)).toContain(
      '<GlowCard preset="ember" speed="normal" reverse>',
    );
    expect(write(presetValues(controls, presets[0]), presets[0])).toContain("<GlowCard>");
    expect(write({ ...presetValues(controls, presets[0]), glow: "#c2410c" }, presets[0])).toContain(
      '<GlowCard glow="#c2410c">',
    );
  });

  it("reads and writes the address against the preset", () => {
    const { values } = valuesFromQuery(
      controls,
      new URLSearchParams("preset=ember&reverse=true"),
      presetValues(controls, ember),
    );
    expect(values).toEqual({ speed: "slow", reverse: true, glow: "chart-1" });
    expect(queryFor(controls, values, undefined, presetValues(controls, ember))).toBe(
      "reverse=true",
    );
  });

  it("takes a colour of the reader's own, tidied to one spelling", () => {
    expect(parseValue(glow, "chart-1")).toBe("chart-1");
    expect(parseValue(glow, "#C2410C")).toBe("#c2410c");
    for (const colour of [
      "#abc",
      "#c2410c80",
      "rgb(194 65 12)",
      "rgba(194, 65, 12, 0.5)",
      "hsl(17deg 88% 40%)",
      "oklch(0.55 0.18 41 / 80%)",
      "lab(50% none -20)",
    ]) {
      expect(parseColour(colour), colour).toBe(colour);
    }
  });

  it("refuses anything that isn't a plain colour, so a link can't bring in other CSS", () => {
    for (const raw of [
      "",
      "red",
      "chart-9",
      "#12",
      "#12345",
      "#gggggg",
      "var(--danger)",
      "url(https://example.com/a.png)",
      "#c2410c;background:url(//example.com)",
      "#c2410c}body{display:none",
      "rgb(1 2 3);--x:1",
      "rgb(1 2 3) url(x)",
      "rgb(var(--x) 2 3)",
      "color-mix(in srgb, red, blue)",
      "rgb(1 2)",
      "expression(alert(1))",
      "#c2410c\n",
      `rgb(${"1".repeat(80)} 2 3)`,
    ]) {
      // A line break at the end is trimmed away, so the colour alone is kept.
      expect(parseColour(raw), raw).toBe(raw === "#c2410c\n" ? "#c2410c" : undefined);
    }
    const { values, invalid } = valuesFromQuery(
      controls,
      new URLSearchParams([["glow", "#c2410c;color:red"]]),
    );
    expect(values.glow).toBe("accent");
    expect(invalid).toEqual(["glow"]);
  });
});
