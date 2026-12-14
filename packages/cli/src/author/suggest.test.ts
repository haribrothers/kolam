import { findRawValues } from "@kolamui/registry";
import { describe, expect, it } from "vitest";
import { durationToken, nearestColourToken, tokenAdvice } from "./suggest";

const advice = (line: string) =>
  findRawValues(line, { sizes: true }).map((value) => `${value.text}: ${tokenAdvice(value, line)}`);

describe("US-CLI-18", () => {
  it("names the nearest token by ΔE, and says to add one when none is close", () => {
    expect(nearestColourToken("#1F7A4D")).toBe("success");
    expect(nearestColourToken("#E0502A")).toBe("accent");
    expect(nearestColourToken("#123456")).toBeUndefined();
  });

  it("suggests the token for raw colours, sizes and durations", () => {
    expect(advice('style={{ borderColor: "#1F7A4D" }}')).toEqual([
      "#1F7A4D: Use the success token.",
    ]);
    expect(advice('className="text-[#1F7A4D] h-[38px] duration-[180ms]"')).toEqual([
      "#1F7A4D: Use text-success.",
      "h-[38px]: Use h-control-md.",
      "duration-[180ms]: Use duration-fast.",
    ]);
    expect(advice('className="h-[37px] bg-[#123456]"')).toEqual([
      "h-[37px]: Add a token to your theme.",
      "#123456: Add a token to your theme.",
    ]);
  });

  it("never suggests a duration slower than the one written", () => {
    expect(durationToken(120)).toBe("duration-fast");
    expect(durationToken(199)).toBe("duration-fast");
    expect(durationToken(200)).toBe("duration-base");
    expect(durationToken(50)).toBe("duration-fast");
  });
});

describe("US-TOK-13", () => {
  const surfaceAdvice = (line: string, item = "pricing-card") =>
    findRawValues(line, { surfaces: true })
      .filter((value) => ["border", "shadow", "filter"].includes(value.kind))
      .map((value) => `${value.text}: ${tokenAdvice(value, line, item)}`);

  it("names the token to read for a raw border width, shadow or backdrop filter", () => {
    expect(
      surfaceAdvice('className="border-2 shadow-md shadow-[0_2px_0_#000] backdrop-blur-sm"'),
    ).toEqual([
      "border-2: Use border-[length:var(--border-width-control,2px)] on a control or border-[length:var(--border-width-surface,2px)] on a surface.",
      "shadow-md: Use shadow-[shadow:var(--pricing-card-shadow,var(--shadow-overlay))] so a look can change it.",
      "shadow-[0_2px_0_#000]: Use shadow-[shadow:var(--pricing-card-shadow,0_2px_0_#000)] so a look can change it.",
      "backdrop-blur-sm: Use backdrop-filter-[var(--overlay-filter,none)] on an overlay or backdrop-filter-[var(--card-filter,none)] on a card; a look sets the blur.",
    ]);
    expect(surfaceAdvice("style={{ boxShadow: '0 1px 2px black', borderWidth: 3 }}")).toEqual([
      "boxShadow: '0 1px 2px black: Use box-shadow: var(--pricing-card-shadow, 0 1px 2px black) so a look can change it.",
      "borderWidth: 3: Use var(--border-width-control, 3px) on a control or var(--border-width-surface, 3px) on a surface.",
    ]);
  });
});
