import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { painterAt } from "../../test/painter";

import { ContourLines } from ".";
import { createContourLines } from "./contour-lines.engine";
import { controls } from "./controls";
import { contourLinesPresets } from "./presets";

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

describe("US-MOT-55 ContourLines", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <ContourLines data-testid="box">
        <h2>Forty trails, one map</h2>
      </ContourLines>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(screen.getByRole("heading", { name: "Forty trails, one map" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen and in a hidden tab, and marks itself still with reduced motion", () => {
    const { unmount } = render(<ContourLines data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<ContourLines data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers 4 presets, the first of them its defaults", () => {
    expect(Object.keys(contourLinesPresets)).toEqual([
      "nilgiri-map",
      "tea-slopes",
      "deccan-dusk",
      "river-bed",
    ]);
    expect(Object.values(contourLinesPresets)[0]).toEqual({});
  });

  it("shows a still SVG where a canvas can't be drawn, and logs nothing", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const error = vi.spyOn(console, "error");
    const warn = vi.spyOn(console, "warn");
    render(<ContourLines data-testid="box" />);
    const box = screen.getByTestId("box");
    act(() => observeScreen.show(box));
    await waitFor(() => expect(box.querySelector("[data-fallback]")).not.toBeNull());
    expect(box.querySelector("canvas")).toBeNull();
    const lines = box.querySelectorAll("svg[data-fallback] path");
    expect(lines).toHaveLength(24);
    expect(lines[0]).toHaveAttribute("stroke", "var(--faint-foreground)");
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  it("draws its lines on with the trace duration, then shifts slowly", () => {
    const { play, draw } = painterAt(createContourLines, controls);
    const drawn = () => draw("lineTo").length;
    play(0.3);
    const some = drawn();
    play(0.5);
    const more = drawn();
    expect(more).toBeGreaterThan(some);
    play(0.6);
    expect(drawn()).toBeGreaterThan(more);
    const places = () => draw("moveTo").map((call) => call.args);
    const before = places();
    play(0.5);
    expect(places()).not.toEqual(before);
  });

  it("has a line at each of 24 heights in the faint text colour, or as many as it is told", () => {
    expect(controls.parse({})).toMatchObject({ lines: 24, color: "faint-foreground" });
    const strokes = (lines: number) =>
      painterAt(createContourLines, controls, { lines }, { still: true }).draw("stroke").length;
    // The highest and the lowest may be off this piece of land.
    expect(strokes(24)).toBeGreaterThan(12);
    expect(strokes(24)).toBeLessThanOrEqual(24);
    expect(strokes(60)).toBeGreaterThan(strokes(24));
  });

  it("shows every line from the start, still, with reduced motion", () => {
    const { play, draw } = painterAt(createContourLines, controls, {}, { still: true });
    const first = draw("lineTo").map((call) => call.args);
    expect(first.length).toBeGreaterThan(500);
    play(3);
    expect(draw("lineTo").map((call) => call.args)).toEqual(first);
  });
});
