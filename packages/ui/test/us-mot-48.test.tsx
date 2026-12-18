// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { createElement, type FunctionComponent } from "react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { GlowCard } from "../src/glow-card";
import { glowCardPresets } from "../src/glow-card/presets";
import { KolamCheck } from "../src/kolam-check";
import { kolamCheckPresets } from "../src/kolam-check/presets";
import { KolamPattern } from "../src/kolam-pattern";
import { kolamPatternPresets } from "../src/kolam-pattern/presets";
import { KolamSpinner } from "../src/kolam-spinner";
import { kolamSpinnerPresets } from "../src/kolam-spinner/presets";
import { Marquee } from "../src/marquee";
import { marqueePresets } from "../src/marquee/presets";
import { NumberRoll } from "../src/number-roll";
import { numberRollPresets } from "../src/number-roll/presets";
import { PulliField } from "../src/pulli-field";
import { pulliFieldPresets } from "../src/pulli-field/presets";
import { TextShimmer } from "../src/text-shimmer";
import { textShimmerPresets } from "../src/text-shimmer/presets";
import { Typewriter } from "../src/typewriter";
import { typewriterPresets } from "../src/typewriter/presets";
import { tokenColor } from "../system/color";
import { withPreset } from "../system/preset";

beforeAll(() => {
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia;
});
afterEach(() => cleanup());

type Props = Record<string, unknown>;
const items = [
  ["glow-card", GlowCard, glowCardPresets, { children: "Card" }],
  ["kolam-check", KolamCheck, kolamCheckPresets, {}],
  ["kolam-pattern", KolamPattern, kolamPatternPresets, {}],
  ["kolam-spinner", KolamSpinner, kolamSpinnerPresets, {}],
  ["marquee", Marquee, marqueePresets, { children: "Item" }],
  ["number-roll", NumberRoll, numberRollPresets, { value: 12840 }],
  ["pulli-field", PulliField, pulliFieldPresets, {}],
  ["text-shimmer", TextShimmer, textShimmerPresets, { children: "Text" }],
  ["typewriter", Typewriter, typewriterPresets, { text: "Text" }],
] as unknown as [string, FunctionComponent<Props>, Record<string, Props>, Props][];

/** The item's markup, without React's generated ids. */
const html = (item: FunctionComponent<Props>, props: Props) => {
  const { container, unmount } = render(createElement(item, props));
  const markup = container.innerHTML.replace(/_r_\w+_/g, "id");
  unmount();
  return markup;
};

describe("US-MOT-48 the preset prop", () => {
  it.each(items)(
    "%s renders each preset as its values written out",
    (_name, item, presets, own) => {
      for (const [preset, values] of Object.entries(presets)) {
        const named = html(item, { ...own, preset });
        expect(named, preset).toBe(html(item, { ...own, ...values }));
        expect(named, preset).not.toMatch(/\spreset=/);
      }
      // The first preset is the defaults.
      expect(html(item, { ...own, preset: Object.keys(presets)[0] })).toBe(html(item, own));
    },
  );

  it("lets a prop of its own win over the preset, and an undefined one leave it", () => {
    const presets = { plain: {}, loud: { size: 3, tone: "red" } };
    expect(withPreset({ preset: "loud", size: 1, tone: undefined } as Props, presets)).toEqual({
      size: 1,
      tone: "red",
    });
    expect(withPreset({ preset: "gone", size: 1 } as Props, presets)).toEqual({ size: 1 });
  });

  it("takes a theme token or any CSS colour, and falls back to the accent for a missing chart colour", () => {
    expect(tokenColor("accent")).toBe("var(--accent)");
    expect(tokenColor("faint-foreground")).toBe("var(--faint-foreground)");
    expect(tokenColor("chart-2")).toBe("var(--chart-2, var(--accent))");
    expect(tokenColor("#c2410c")).toBe("#c2410c");
    expect(tokenColor("oklch(0.55 0.18 41)")).toBe("oklch(0.55 0.18 41)");
  });

  it("gives a custom colour to every colour prop", () => {
    for (const [item, props] of [
      [GlowCard, { glow: "#c2410c" }],
      [KolamPattern, { lineColor: "#c2410c" }],
      [KolamSpinner, { color: "#c2410c" }],
      [PulliField, { dotColor: "#c2410c" }],
      [PulliField, { crest: "#c2410c" }],
    ] as unknown as [FunctionComponent<Props>, Props][]) {
      expect(html(item, props)).toContain("#c2410c");
    }
  });
});
