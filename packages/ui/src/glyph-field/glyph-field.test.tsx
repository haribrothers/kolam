import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { painterAt } from "../../test/painter";

import { GlyphField } from ".";
import { controls } from "./controls";
import { createGlyphField } from "./glyph-field.engine";
import { glyphFieldPresets } from "./presets";

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

describe("US-MOT-55 GlyphField", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <GlyphField data-testid="box">
        <h2>Type that says where it is from</h2>
      </GlyphField>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(screen.getByRole("heading", { name: "Type that says where it is from" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen and in a hidden tab, and marks itself still with reduced motion", () => {
    const { unmount } = render(<GlyphField data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<GlyphField data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers 5 presets, the first of them its defaults", () => {
    expect(Object.keys(glyphFieldPresets)).toEqual([
      "night-letters",
      "kolam-spelled",
      "railway-board",
      "palm-leaf",
      "bazaar-neon",
    ]);
    expect(Object.values(glyphFieldPresets)[0]).toEqual({});
  });

  const field = (look = {}, around = {}) => painterAt(createGlyphField, controls, look, around);
  const rows = (calls: { name: string; args: unknown[] }[]) =>
    calls.filter(({ name }) => name === "fillText").map(({ args }) => String(args[0]));

  it("is a field of glyphs in the faint text colour that slowly rearranges", () => {
    const { play, draw } = field();
    const before = rows(draw());
    expect(before.join("").replaceAll(" ", "").length).toBeGreaterThan(300);
    expect(new Set(draw("fillText").map((call) => call.fill)).size).toBe(1);
    play(0.1);
    const soon = rows(draw());
    play(4);
    const later = rows(draw());
    expect(later).not.toEqual(before);
    // Little changes in a tenth of a second.
    const changed = (now: string[]) => now.filter((row) => !before.includes(row)).length;
    expect(changed(soon)).toBeLessThan(changed(later) * 0.8);
  });

  it("changes its colours with style", () => {
    const inks = (style: string) =>
      new Set(
        field({ style: style as "calm" })
          .draw("fillText")
          .map((call) => call.fill),
      ).size;
    expect(inks("calm")).toBe(1);
    expect(inks("terminal")).toBeGreaterThan(1);
    expect(inks("gradient")).toBeGreaterThan(3);
    expect(inks("neon")).toBeGreaterThan(2);
  });

  it("gathers its glyphs to spell a word, then scatters them again", () => {
    const { play, draw } = field({ text: "kolam" });
    // The word's glyphs are drawn one by one; the field's are drawn a row at a time.
    const word = () => draw("fillText").filter(({ args }) => String(args[0]).length === 1);
    const spread = () => {
      const heights = word().map(({ args }) => args[2] ?? 0);
      return Math.max(...heights) - Math.min(...heights);
    };
    play(3);
    const loose = spread();
    play(4);
    const spelled = spread();
    expect(word().length).toBeGreaterThan(30);
    expect(spelled).toBeLessThan(loose);
    play(6.5);
    // One may be left: a row of the field with a single glyph in it.
    expect(word().length).toBeLessThan(5);
  });

  it("shifts bands sideways with glitch, no more than 3 times a second", () => {
    const { play, draw } = field({ effect: "glitch", speed: 3 });
    const starts = () => JSON.stringify(draw("fillText").map(({ args }) => args[1]));
    let before = starts();
    let shifts = 0;
    for (let step = 0; step < 500; step++) {
      play(0.02);
      const now = starts();
      if (new Set(JSON.parse(now)).size !== new Set(JSON.parse(before)).size) shifts++;
      before = now;
    }
    expect(shifts).toBeGreaterThan(4);
    expect(shifts).toBeLessThanOrEqual(30);
  });

  it("holds one still frame with reduced motion, the word spelled", () => {
    const { play, draw } = field({ text: "kolam" }, { still: true });
    const first = draw("fillText").map((call) => call.args);
    expect(first.filter(([glyph]) => String(glyph).length === 1).length).toBeGreaterThan(30);
    play(3);
    expect(draw("fillText").map((call) => call.args)).toEqual(first);
  });
});
