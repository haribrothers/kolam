import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { painterAt } from "../../test/painter";

import { StarKolam } from ".";
import { controls } from "./controls";
import { starKolamPresets } from "./presets";
import { createStarKolam } from "./star-kolam.engine";

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

describe("US-MOT-58 StarKolam", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <StarKolam data-testid="box">
        <h2>Sleep under the stars</h2>
      </StarKolam>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(screen.getByRole("heading", { name: "Sleep under the stars" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen and in a hidden tab, and marks itself still with reduced motion", () => {
    const { unmount } = render(<StarKolam data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<StarKolam data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers 4 presets, the first of them its defaults", () => {
    expect(Object.keys(starKolamPresets)).toEqual([
      "clear-night",
      "saptarishi",
      "new-moon",
      "diwali-sky",
    ]);
    expect(Object.values(starKolamPresets)[0]).toEqual({});
  });

  it("joins a group of stars into a kolam every 6 s, which fades again", () => {
    const { play, draw } = painterAt(createStarKolam, controls);
    const lines = () => draw("stroke").reduce((most, call) => Math.max(most, call.alpha), 0);
    play(0.2);
    expect(lines()).toBe(0);
    play(3);
    expect(lines()).toBeGreaterThan(0.5);
    play(2.75);
    expect(lines()).toBeLessThan(0.05);
    play(3.2);
    expect(lines()).toBeGreaterThan(0.5);
  });

  it("draws half as many stars on a touch screen", () => {
    const fine = painterAt(createStarKolam, controls).draw("arc").length;
    const coarse = painterAt(createStarKolam, controls, {}, { coarse: true }).draw("arc").length;
    expect(fine).toBeGreaterThanOrEqual(160);
    expect(fine - coarse).toBe(80);
  });

  it("twinkles far slower than three times a second", () => {
    const { painter, scene, draw } = painterAt(createStarKolam, controls, { twinkle: 1 });
    const changes = new Map<number, number>();
    let before: number[] = [];
    const way: number[] = [];
    for (let frame = 0; frame < 150; frame++) {
      painter.advance(0.02, scene);
      const now = draw("arc")
        .slice(0, 100)
        .map((call) => call.alpha);
      for (const [index, alpha] of now.entries()) {
        const next = Math.sign(alpha - (before[index] ?? alpha));
        if (next && way[index] && next !== way[index])
          changes.set(index, (changes.get(index) ?? 0) + 1);
        if (next) way[index] = next;
      }
      before = now;
    }
    // Over three seconds, so nine would be three a second.
    expect(Math.max(0, ...changes.values())).toBeLessThanOrEqual(4);
  });

  it("holds one joined kolam with reduced motion", () => {
    const { draw } = painterAt(createStarKolam, controls, {}, { still: true });
    expect(draw("stroke").some((call) => call.alpha > 0.5)).toBe(true);
  });
});
