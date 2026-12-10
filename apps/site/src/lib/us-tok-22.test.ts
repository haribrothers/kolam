import { tokens } from "@kolamui/tokens";
import { describe, expect, it } from "vitest";
import {
  blockWithChanges,
  changedSliderTokens,
  looksShowcaseData,
  showcaseLookIds,
} from "./looks-showcase";

const data = looksShowcaseData(tokens);
const glass = data.looks.find((look) => look.id === "glass");
if (!glass) throw new Error("no glass look");

describe("US-TOK-22 looks showcase data", () => {
  it("offers the five looks in order, each with its tokens grouped and counted", () => {
    expect(data.looks.map((look) => look.id)).toEqual([...showcaseLookIds]);
    for (const look of data.looks) {
      const listed = look.groups.flatMap((group) => group.tokens);
      expect(listed).toHaveLength(look.count);
    }
  });

  it("reads the slider defaults from the Glass look", () => {
    expect(data.sliders).toEqual({
      frostBlur: 28,
      tint: 66,
      refraction: 48,
      liquidBlur: 3,
      highlightSize: 180,
      highlightIntensity: 20,
    });
  });

  it("lists only the sliders that moved, as the tokens they write", () => {
    expect(changedSliderTokens(data.sliders, data.sliders)).toEqual({});
    expect(
      changedSliderTokens({ ...data.sliders, frostBlur: 12, highlightIntensity: 35 }, data.sliders),
    ).toEqual({
      "--overlay-filter": "blur(12px) saturate(180%)",
      "--specular-intensity": "35%",
    });
  });

  it("copies the look block with slider changes, adding tokens the look doesn't set", () => {
    const copied = blockWithChanges(glass.block, {
      "--glass-refraction": "60",
      "--specular-size": "240px",
    });
    expect(copied).toContain("  --glass-refraction: 60;");
    expect(copied).not.toContain("--glass-refraction: 48;");
    expect(copied).toContain("  --specular-size: 240px;");
    expect(copied.startsWith("/* kolam:look glass */")).toBe(true);
    expect(copied.trimEnd().endsWith("/* kolam:look end */")).toBe(true);
    expect(blockWithChanges(glass.block, {})).toBe(glass.block);
  });
});
