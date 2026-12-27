import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { painterAt } from "../../test/painter";

import { LoomWeave } from ".";
import { controls } from "./controls";
import { createLoomWeave } from "./loom-weave.engine";
import { loomWeavePresets } from "./presets";

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

describe("US-MOT-60 LoomWeave", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <LoomWeave data-testid="box">
        <h2>Woven in Kanchipuram</h2>
      </LoomWeave>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(screen.getByRole("heading", { name: "Woven in Kanchipuram" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen and in a hidden tab, and marks itself still with reduced motion", () => {
    const { unmount } = render(<LoomWeave data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<LoomWeave data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers 4 presets, the first of them its defaults", () => {
    expect(Object.keys(loomWeavePresets)).toEqual([
      "madras-check",
      "kanchi-silk",
      "indigo-khadi",
      "temple-blanket",
    ]);
    expect(Object.values(loomWeavePresets)[0]).toEqual({});
  });

  /** How far down the woven cloth reaches, from the stretches it is clipped to. */
  const wovenTo = (calls: { name: string; args: number[] }[]) =>
    Math.max(
      0,
      ...calls
        .filter(({ name }) => name === "rect")
        .map(({ args }) => (args[1] ?? 0) + (args[3] ?? 0)),
    );

  it("weaves row by row until the cloth fills the box, holds, and starts again", () => {
    const { play, draw } = painterAt(createLoomWeave, controls, { size: 40 });
    play(0.5);
    const first = wovenTo(draw());
    expect(first).toBeLessThan(200);
    play(1);
    const second = wovenTo(draw());
    expect(second).toBeGreaterThan(first);
    play(2);
    expect(wovenTo(draw())).toBeGreaterThanOrEqual(400);
    // Ten rows, the hold and the fade are over within eight seconds.
    play(4.6);
    expect(wovenTo(draw())).toBeLessThan(200);
  });

  it("weaves slower and faster with speed", () => {
    const reached = (speed: "normal" | "slow" | "fast") => {
      const { play, draw } = painterAt(createLoomWeave, controls, { size: 40, speed });
      play(1);
      return wovenTo(draw());
    };
    expect(reached("slow")).toBeLessThan(reached("normal"));
    expect(reached("fast")).toBeGreaterThan(reached("normal"));
  });

  it("shows the finished cloth with reduced motion", () => {
    const { draw } = painterAt(createLoomWeave, controls, {}, { still: true });
    expect(wovenTo(draw())).toBeGreaterThanOrEqual(400);
  });
});
