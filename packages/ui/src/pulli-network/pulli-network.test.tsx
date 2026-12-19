import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { painterAt } from "../../test/painter";

import { PulliNetwork } from ".";
import { controls } from "./controls";
import { pulliNetworkPresets } from "./presets";
import { createPulliNetwork } from "./pulli-network.engine";

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

describe("US-MOT-58 PulliNetwork", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <PulliNetwork data-testid="box">
        <h2>Meet your street</h2>
      </PulliNetwork>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(screen.getByRole("heading", { name: "Meet your street" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen and in a hidden tab, and marks itself still with reduced motion", () => {
    const { unmount } = render(<PulliNetwork data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<PulliNetwork data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers 4 presets, the first of them its defaults", () => {
    expect(Object.keys(pulliNetworkPresets)).toEqual([
      "courtyard-thread",
      "jasmine-string",
      "fishing-net",
      "lamp-festival",
    ]);
    expect(Object.values(pulliNetworkPresets)[0]).toEqual({});
  });

  it("joins dots that are near with strokes that thin as they part", () => {
    const { draw } = painterAt(createPulliNetwork, controls, { count: 80 });
    const widths = draw("stroke").map((call) => call.width);
    expect(widths.length).toBeGreaterThan(20);
    expect(Math.max(...widths)).toBeLessThanOrEqual(2);
    expect(Math.min(...widths)).toBeLessThan(0.6);
    expect(
      painterAt(createPulliNetwork, controls, { reach: 60 }).draw("stroke").length,
    ).toBeLessThan(widths.length);
  });

  const apart = (calls: { args: number[] }[]) =>
    calls.reduce(
      (sum, { args }) => sum + Math.hypot((args[0] ?? 0) - 400, (args[1] ?? 0) - 200),
      0,
    );

  it("gathers the dots toward the pointer, and not with pointer none", () => {
    const pointer = { x: 400, y: 200, vx: 0, vy: 0, inside: true };
    const spread = (look: object) => {
      const { play, draw } = painterAt(
        createPulliNetwork,
        controls,
        { speed: 0, ...look },
        { pointer },
      );
      const before = apart(draw("arc"));
      play(2);
      return apart(draw("arc")) / before;
    };
    expect(spread({})).toBeLessThan(0.95);
    expect(spread({ pointer: "none" })).toBeCloseTo(1);
  });

  it("draws half as many dots on a touch screen, and drifts slowly", () => {
    expect(painterAt(createPulliNetwork, controls, {}, { coarse: true }).draw("arc")).toHaveLength(
      40,
    );
    const { play, draw } = painterAt(createPulliNetwork, controls);
    const [from] = draw("arc");
    play(1);
    const [to] = draw("arc");
    const moved = Math.hypot(
      (to?.args[0] ?? 0) - (from?.args[0] ?? 0),
      (to?.args[1] ?? 0) - (from?.args[1] ?? 0),
    );
    expect(moved).toBeGreaterThan(0);
    expect(moved).toBeLessThan(40);
  });

  it("holds still with reduced motion", () => {
    const { play, draw } = painterAt(createPulliNetwork, controls, {}, { still: true });
    const first = draw().map((call) => call.args);
    play(1);
    expect(draw().map((call) => call.args)).toEqual(first);
  });
});
