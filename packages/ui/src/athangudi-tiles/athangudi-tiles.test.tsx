import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { painterAt } from "../../test/painter";

import { AthangudiTiles } from ".";
import { createAthangudiTiles } from "./athangudi-tiles.engine";
import { controls } from "./controls";
import { athangudiTilesPresets } from "./presets";

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

describe("US-MOT-60 AthangudiTiles", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <AthangudiTiles data-testid="box">
        <h2>A house in Karaikudi</h2>
      </AthangudiTiles>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(screen.getByRole("heading", { name: "A house in Karaikudi" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen and in a hidden tab, and marks itself still with reduced motion", () => {
    const { unmount } = render(<AthangudiTiles data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<AthangudiTiles data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers 4 presets, the first of them its defaults", () => {
    expect(Object.keys(athangudiTilesPresets)).toEqual([
      "chettinad-hall",
      "temple-star",
      "verandah-border",
      "kitchen-floor",
    ]);
    expect(Object.values(athangudiTilesPresets)[0]).toEqual({});
  });

  beforeEach(() => window.sessionStorage.clear());

  it("lays tiles one at a time from a corner until the floor is complete", () => {
    const { play, draw } = painterAt(createAthangudiTiles, controls, { once: true });
    const places = () => draw("translate").map((call) => [call.args[0] ?? 0, call.args[1] ?? 0]);
    expect(places()).toHaveLength(0);
    play(0.1);
    const [first] = places();
    // The first is in the top corner at the start.
    expect(first?.[0]).toBeLessThan(104);
    expect(first?.[1]).toBeLessThan(104);
    const counts = [0.5, 0.5, 0.5].map((seconds) => {
      play(seconds);
      return places().length;
    });
    expect(counts).toEqual([...counts].sort((a, b) => a - b));
    expect(new Set(counts).size).toBe(3);
    play(10);
    // 800 × 400 takes 8 × 4 whole tiles.
    expect(places()).toHaveLength(32);
  });

  it("starts from the other corner with corner end, and on right-to-left pages", () => {
    const firstAt = (look: object, around: object) => {
      const { play, draw } = painterAt(
        createAthangudiTiles,
        controls,
        { once: true, ...look },
        around,
      );
      play(0.1);
      return draw("translate")[0]?.args[0] ?? 0;
    };
    expect(firstAt({ corner: "end" }, {})).toBeGreaterThan(700);
    expect(firstAt({}, { rtl: true })).toBeGreaterThan(700);
  });

  it("plays once on a page in a session, and shows the finished floor on later visits", () => {
    const visit = () => painterAt(createAthangudiTiles, controls, { once: true });
    visit().play(12);
    expect(visit().draw("translate")).toHaveLength(32);
  });

  it("shows the finished floor with reduced motion, in each of its three patterns", () => {
    for (const pattern of ["rosette", "star", "border"] as const) {
      const { draw } = painterAt(
        createAthangudiTiles,
        controls,
        { pattern, once: true },
        { still: true },
      );
      expect(draw("translate")).toHaveLength(32);
    }
  });
});
