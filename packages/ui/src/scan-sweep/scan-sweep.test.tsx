import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { painterAt } from "../../test/painter";
import { ScanSweep } from ".";
import { controls } from "./controls";
import { scanSweepPresets } from "./presets";
import { createScanSweep } from "./scan-sweep.engine";
import { samplePoints } from "./styles";

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

describe("US-MOT-54 ScanSweep", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <ScanSweep data-testid="box">
        <h2>Every server, watched</h2>
      </ScanSweep>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(screen.getByRole("heading", { name: "Every server, watched" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen and in a hidden tab, and marks itself still with reduced motion", () => {
    const { unmount } = render(<ScanSweep data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<ScanSweep data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers 4 presets, the first of them its defaults", () => {
    expect(Object.keys(scanSweepPresets)).toEqual([
      "lighthouse",
      "shore-watch",
      "sonar-blue",
      "bell-tower",
    ]);
    expect(Object.values(scanSweepPresets)[0]).toEqual({});
  });

  const points = [{ x: 75, y: 50 }];
  /** The point's ping: the widest circle drawn round it, and how strong it is. */
  const pingOf = (calls: { name: string; args: number[]; alpha: number }[]) =>
    calls
      .filter(({ name, args }) => name === "arc" && args[0] === 600 && args[1] === 200)
      .sort((a, b) => (b.args[2] ?? 0) - (a.args[2] ?? 0))[0];

  it("sweeps once every 4 s", () => {
    const { painter, scene } = painterAt(createScanSweep, controls, { points: samplePoints });
    expect(painter.period?.(scene.settings)).toBe(4);
    expect(painter.period?.({ ...scene.settings, speed: 2 })).toBe(2);
  });

  it("pings a point as the arm passes, fading over 1.6 s", () => {
    // The arm starts pointing up, so it passes a point straight to the right after a quarter turn.
    const { play, draw } = painterAt(createScanSweep, controls, { points });
    play(1.04);
    const fresh = pingOf(draw());
    play(0.8);
    const later = pingOf(draw());
    expect(later?.args[2]).toBeGreaterThan(fresh?.args[2] ?? 0);
    play(0.8);
    const gone = pingOf(draw());
    expect(gone?.args[2]).toBeLessThan(fresh?.args[2] ?? 0);
  });

  it("sends a straight beam across with style beam, which pings as it crosses", () => {
    const { play, draw } = painterAt(createScanSweep, controls, { style: "beam", points });
    play(3.2);
    expect(draw("fillRect").length).toBeGreaterThan(0);
    const before = draw("arc").length;
    expect(before).toBeGreaterThan(1);
    expect(draw("createConicGradient")).toEqual([]);
  });

  it("holds one still frame with reduced motion", () => {
    const around = { still: true };
    const { play, draw } = painterAt(createScanSweep, controls, { points: samplePoints }, around);
    const first = draw().map((call) => call.args);
    play(1);
    expect(draw().map((call) => call.args)).toEqual(first);
  });
});
