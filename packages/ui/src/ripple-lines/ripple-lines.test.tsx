import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { painterAt } from "../../test/painter";

import { RippleLines } from ".";
import { controls } from "./controls";
import { rippleLinesPresets } from "./presets";
import { createRippleLines } from "./ripple-lines.engine";

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

describe("US-MOT-28 RippleLines", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <RippleLines data-testid="box">
        <h2>Learn the veena</h2>
      </RippleLines>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(screen.getByRole("heading", { name: "Learn the veena" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen and in a hidden tab, and marks itself still with reduced motion", () => {
    const { unmount } = render(<RippleLines data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<RippleLines data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers 4 presets, the first of them its defaults", () => {
    expect(Object.keys(rippleLinesPresets)).toEqual([
      "backwaters",
      "veena-strings",
      "monsoon-wind",
      "palm-fronds",
    ]);
    expect(Object.values(rippleLinesPresets)[0]).toEqual({});
  });

  /** Each line as the heights it passes through. */
  const linesOf = (calls: { name: string; args: number[] }[]) => {
    const lines: number[][] = [];
    for (const { name, args } of calls) {
      if (name === "moveTo") lines.push([args[1] ?? 0]);
      if (name === "lineTo") lines.at(-1)?.push(args[1] ?? 0);
    }
    return lines;
  };

  it("swells parallel lines in the faint text colour in slow waves", () => {
    const { play, draw, painter, scene } = painterAt(createRippleLines, controls);
    expect(painter.colors(scene.settings)[0]).toBe("var(--faint-foreground)");
    const before = linesOf(draw());
    expect(before).toHaveLength(42);
    // They bend, but never cross.
    for (const [index, line] of before.slice(1).entries())
      for (const [at, y] of line.entries()) expect(y).toBeGreaterThan(before[index]?.[at] ?? 0);
    play(0.5);
    const after = linesOf(draw());
    expect(after).not.toEqual(before);
    const moved = after.flatMap((line, index) =>
      line.map((y, at) => Math.abs(y - (before[index]?.[at] ?? 0))),
    );
    expect(Math.max(...moved)).toBeLessThan(40);
  });

  it("lets the lines drift loose and cross with mode float", () => {
    const lines = linesOf(painterAt(createRippleLines, controls, { mode: "float" }).draw());
    const crossed = lines.slice(1).some((line, index) => {
      const above = line.map((y, at) => y > (lines[index]?.[at] ?? 0));
      return above.includes(true) && above.includes(false);
    });
    expect(crossed).toBe(true);
  });

  it("holds one still frame with reduced motion", () => {
    const { play, draw } = painterAt(createRippleLines, controls, {}, { still: true });
    const first = draw().map((call) => call.args);
    play(2);
    expect(draw().map((call) => call.args)).toEqual(first);
  });
});
