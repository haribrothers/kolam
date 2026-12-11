import { describe, expect, it } from "vitest";
import { parseSvg } from "../icons/svg";
import {
  applyIllustrationSettings,
  colourRoles,
  drawingViewBox,
  isIllustrationFile,
  parseColour,
} from "./art";

const aliases = { lib: "@/lib" };

describe("US-ICN-11 illustration colours", () => {
  it("reads hex, rgb(), hsl() and common names", () => {
    expect(parseColour("#fff")).toEqual({ r: 1, g: 1, b: 1 });
    expect(parseColour("rgb(255, 0, 0)")).toEqual({ r: 1, g: 0, b: 0 });
    expect(parseColour("hsl(0, 0%, 0%)")).toEqual({ r: 0, g: 0, b: 0 });
    expect(parseColour("black")).toEqual({ r: 0, g: 0, b: 0 });
    expect(parseColour("var(--x)")).toBeUndefined();
  });

  it("makes the darkest line foreground, the most saturated accent and the light rest faint", () => {
    const roles = colourRoles([
      { value: "#334155", property: "stroke" },
      { value: "#1F2937", property: "stroke" },
      { value: "#D9A86C", property: "fill" },
      { value: "#E4572E", property: "fill" },
      { value: "#D6D3D1", property: "fill" },
      { value: "#FFFFFF", property: "fill" },
    ]);
    expect(roles.get("#1f2937")).toBe("foreground");
    expect(roles.get("#e4572e")).toBe("accent");
    expect(roles.get("#d6d3d1")).toBe("faint-foreground");
    expect(roles.get("#d9a86c")).toBe("faint-foreground");
    expect(roles.get("#ffffff")).toBe("background");
    // Another near-black line stays a line.
    expect(roles.get("#334155")).toBe("foreground");
  });

  it("uses the darkest colour of any kind when nothing is a line, and needs a real hue for the accent", () => {
    const roles = colourRoles([
      { value: "#000", property: "fill" },
      { value: "#999", property: "fill" },
    ]);
    expect(roles.get("#000")).toBe("foreground");
    expect(roles.get("#999")).toBe("faint-foreground");
    expect([...roles.values()]).not.toContain("accent");
  });

  it("sizes a drawing by its viewBox, or its width and height", () => {
    expect(drawingViewBox(parseSvg('<svg viewBox="0,0,200,100"></svg>'))).toBe("0 0 200 100");
    expect(drawingViewBox(parseSvg('<svg width="64" height="48"></svg>'))).toBe("0 0 64 48");
    expect(drawingViewBox(parseSvg("<svg></svg>"))).toBeUndefined();
  });
});

describe("US-ICN-11 the Illustration file", () => {
  const file = [
    'import type { ComponentProps } from "react";',
    "",
    "const illustrationPacks: Readonly<Record<string, IllustrationPack>> = {};",
    "",
  ].join("\n");

  it("imports each pack and lists it on the packs line", () => {
    const out = applyIllustrationSettings(file, {
      aliases,
      illustrationPacks: [
        { name: "brand", dir: "./brand-art", keepColours: false },
        { name: "team-art", dir: "./team", keepColours: true },
      ],
    });
    expect(out).toContain(
      'import { pack as brandIllustrations } from "@/lib/illustrations/brand";',
    );
    expect(out).toContain(
      'import { pack as teamArtIllustrations } from "@/lib/illustrations/team-art";',
    );
    expect(out).toContain(
      'const illustrationPacks: Readonly<Record<string, IllustrationPack>> = { "brand": brandIllustrations, "team-art": teamArtIllustrations };',
    );
    expect(out.indexOf("brandIllustrations }")).toBeGreaterThan(out.indexOf('from "react"'));
  });

  it("is the same when run twice, and empties again with no packs", () => {
    const config = {
      aliases,
      illustrationPacks: [{ name: "brand", dir: "./b", keepColours: false }],
    };
    const once = applyIllustrationSettings(file, config);
    expect(applyIllustrationSettings(once, config)).toBe(once);
    expect(applyIllustrationSettings(once, { aliases })).toBe(file);
  });

  it("leaves other files alone", () => {
    const other = 'import { x } from "y";\nexport const a = 1;\n';
    expect(isIllustrationFile(other)).toBe(false);
    expect(applyIllustrationSettings(other, { aliases })).toBe(other);
  });
});
