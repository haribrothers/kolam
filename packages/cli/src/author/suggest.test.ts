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
