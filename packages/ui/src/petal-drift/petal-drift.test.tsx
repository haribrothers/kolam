import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { painterAt } from "../../test/painter";

import { PetalDrift } from ".";
import { controls } from "./controls";
import { createPetalDrift } from "./petal-drift.engine";
import { petalDriftPresets } from "./presets";

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

describe("US-MOT-59 PetalDrift", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <PetalDrift data-testid="box">
        <h2>Meera & Arjun</h2>
      </PetalDrift>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(screen.getByRole("heading", { name: "Meera & Arjun" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen and in a hidden tab, and marks itself still with reduced motion", () => {
    const { unmount } = render(<PetalDrift data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<PetalDrift data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers 4 presets, the first of them its defaults", () => {
    expect(Object.keys(petalDriftPresets)).toEqual([
      "wedding-morning",
      "marigold-garland",
      "jasmine-evening",
      "rose-water",
    ]);
    expect(Object.values(petalDriftPresets)[0]).toEqual({});
  });

  it("lets petals drift down and turn as they fall", () => {
    const { play, draw } = painterAt(createPetalDrift, controls, { wind: 0, sway: 0 });
    const places = () => draw("translate").map((call) => call.args);
    const turns = () => draw("rotate").map((call) => call.args[0]);
    const [before, turned] = [places(), turns()];
    play(0.5);
    const lower = places().filter((at, index) => (at[1] ?? 0) > (before[index]?.[1] ?? 0));
    // All but the few that reached the floor and started again at the top.
    expect(lower.length).toBeGreaterThan(50);
    expect(turns()).not.toEqual(turned);
  });

  it("takes marigold, jasmine or both, 60 of them, and half on a touch screen", () => {
    const drawnOf = (look: object, around = {}) =>
      painterAt(createPetalDrift, controls, look, around).draw("drawImage").length;
    for (const petals of ["both", "marigold", "jasmine"]) expect(drawnOf({ petals })).toBe(60);
    expect(drawnOf({}, { coarse: true })).toBe(30);
  });

  it("rests with reduced motion", () => {
    const { play, draw } = painterAt(createPetalDrift, controls, {}, { still: true });
    const first = draw().map((call) => call.args);
    play(1);
    expect(draw().map((call) => call.args)).toEqual(first);
  });
});
