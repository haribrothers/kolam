import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { painterAt } from "../../test/painter";

import { JaliLight } from ".";
import { controls } from "./controls";
import { createJaliLight } from "./jali-light.engine";
import { jaliLightPresets } from "./presets";

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

describe("US-MOT-60 JaliLight", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <JaliLight data-testid="box">
        <h2>Rooms round a courtyard</h2>
      </JaliLight>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(screen.getByRole("heading", { name: "Rooms round a courtyard" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen and in a hidden tab, and marks itself still with reduced motion", () => {
    const { unmount } = render(<JaliLight data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<JaliLight data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers 4 presets, the first of them its defaults", () => {
    expect(Object.keys(jaliLightPresets)).toEqual([
      "palace-window",
      "honeycomb-hall",
      "garden-trellis",
      "noon-court",
    ]);
    expect(Object.values(jaliLightPresets)[0]).toEqual({});
  });

  it("drifts slowly, as if the sun were moving", () => {
    const { play, draw } = painterAt(createJaliLight, controls);
    const light = () => draw("transform")[0]?.args ?? [];
    const before = light();
    play(2);
    const after = light();
    expect(after).not.toEqual(before);
    // The lean changes by a hair each second.
    expect(Math.abs((after[2] ?? 0) - (before[2] ?? 0))).toBeLessThan(0.2);
  });

  it("carves each of its three screens", () => {
    for (const pattern of ["star", "hexagon", "lattice"] as const) {
      const { painter, scene, calls } = painterAt(createJaliLight, controls, { pattern });
      calls.length = 0;
      painter.prepare?.(scene);
      expect(calls.filter(({ name }) => name === "fill").length).toBeGreaterThan(0);
    }
  });

  it("holds still with reduced motion", () => {
    const { play, draw } = painterAt(createJaliLight, controls, {}, { still: true });
    const first = draw("transform").map((call) => call.args);
    play(3);
    expect(draw("transform").map((call) => call.args)).toEqual(first);
  });
});
