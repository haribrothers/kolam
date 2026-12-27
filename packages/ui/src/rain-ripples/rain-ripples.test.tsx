import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { painterAt } from "../../test/painter";

import { RainRipples } from ".";
import { controls } from "./controls";
import { rainRipplesPresets } from "./presets";
import { createRainRipples } from "./rain-ripples.engine";

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

describe("US-MOT-59 RainRipples", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <RainRipples data-testid="box">
        <h2>Rain by four</h2>
      </RainRipples>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(screen.getByRole("heading", { name: "Rain by four" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen and in a hidden tab, and marks itself still with reduced motion", () => {
    const { unmount } = render(<RainRipples data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<RainRipples data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers 4 presets, the first of them its defaults", () => {
    expect(Object.keys(rainRipplesPresets)).toEqual([
      "first-drops",
      "monsoon-noon",
      "temple-tank",
      "evening-shower",
    ]);
    expect(Object.values(rainRipplesPresets)[0]).toEqual({});
  });

  it("lands drops whose rings spread and fade", () => {
    const { play, draw } = painterAt(createRainRipples, controls, { rate: 1, rings: 1 });
    play(5);
    const rings = () => draw("arc").filter((call) => call.args[2] !== undefined);
    expect(rings().length).toBeGreaterThan(0);
    const {
      painter,
      scene,
      play: on,
      draw: show,
    } = painterAt(createRainRipples, controls, { speed: 1, rate: 1 });
    painter.press?.(123, 45, scene);
    const at = () =>
      show("translate").filter((call) => call.args[0] === 123 && call.args[1] === 45);
    on(0.5);
    expect(at()).toHaveLength(1);
    const widest = () => Math.max(...show("arc").map((call) => call.args[2] ?? 0));
    const young = widest();
    on(0.8);
    expect(widest()).toBeGreaterThan(young);
    on(4);
    expect(at()).toHaveLength(0);
  });

  it("lands about three drops a second, and half as many on a touch screen", () => {
    const landed = (around: object) => {
      const { play, draw } = painterAt(createRainRipples, controls, {}, around);
      play(6);
      return draw("translate").length;
    };
    const [fine, coarse] = [landed({}), landed({ coarse: true })];
    expect(fine).toBeGreaterThanOrEqual(6);
    expect(coarse).toBeLessThan(fine * 0.7);
  });

  it("shows a few still rings with reduced motion", () => {
    const { play, draw } = painterAt(createRainRipples, controls, {}, { still: true });
    const first = draw().map((call) => call.args);
    expect(draw("arc").length).toBeGreaterThan(3);
    play(1);
    expect(draw().map((call) => call.args)).toEqual(first);
  });
});
