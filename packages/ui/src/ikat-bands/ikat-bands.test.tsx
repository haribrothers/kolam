import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { painterAt } from "../../test/painter";

import { IkatBands } from ".";
import { controls } from "./controls";
import { createIkatBands } from "./ikat-bands.engine";
import { ikatBandsPresets } from "./presets";

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

describe("US-MOT-60 IkatBands", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <IkatBands data-testid="box">
        <h2>New in from Pochampally</h2>
      </IkatBands>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(screen.getByRole("heading", { name: "New in from Pochampally" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen and in a hidden tab, and marks itself still with reduced motion", () => {
    const { unmount } = render(<IkatBands data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<IkatBands data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers 4 presets, the first of them its defaults", () => {
    expect(Object.keys(ikatBandsPresets)).toEqual([
      "pochampally",
      "patola-silk",
      "indigo-warp",
      "river-cloth",
    ]);
    expect(Object.values(ikatBandsPresets)[0]).toEqual({});
  });

  it("shifts its bands slowly sideways, neighbours the other way", () => {
    const { play, draw } = painterAt(createIkatBands, controls);
    const firstOfEach = () => {
      const bands = new Map<number, number>();
      for (const { args } of draw("drawImage"))
        if (!bands.has(args[2] ?? 0)) bands.set(args[2] ?? 0, args[1] ?? 0);
      return [...bands.values()];
    };
    play(2);
    const before = firstOfEach();
    play(0.5);
    const moved = firstOfEach().map((x, index) => x - (before[index] ?? 0));
    expect(moved[0]).toBeGreaterThan(0);
    expect(moved[1]).toBeLessThan(0);
    expect(Math.abs(moved[0] ?? 0)).toBeLessThan(20);
  });

  it("runs across or down", () => {
    expect(painterAt(createIkatBands, controls).draw("rotate")).toHaveLength(0);
    expect(
      painterAt(createIkatBands, controls, { direction: "vertical" }).draw("rotate"),
    ).toHaveLength(1);
  });

  it("feathers the edges of its motifs", () => {
    // Each thread is dyed with a gradient that fades at both ends.
    const { painter, scene, calls } = painterAt(createIkatBands, controls);
    calls.length = 0;
    painter.prepare?.(scene);
    expect(calls.filter(({ name }) => name === "createLinearGradient").length).toBeGreaterThan(100);
  });

  it("holds still with reduced motion", () => {
    const { play, draw } = painterAt(createIkatBands, controls, {}, { still: true });
    const first = draw("drawImage").map((call) => call.args.slice(1));
    play(2);
    expect(draw("drawImage").map((call) => call.args.slice(1))).toEqual(first);
  });
});
