import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { shaderAt } from "../../test/gl";

import { LampRings } from ".";
import { controls } from "./controls";
import { createLampRings } from "./lamp-rings.engine";
import { controlsByStyle } from "./looks";
import { lampRingsHomes, lampRingsPresets } from "./presets";
import { type LampRingsLook, lampRingsDefaults } from "./styles";

const motions = ["pulse", "ripple", "breathe"] as const;
const at = (
  look: Partial<LampRingsLook> = {},
  around: Parameters<typeof shaderAt<LampRingsLook>>[3] = {},
) => shaderAt<LampRingsLook>(createLampRings, controls, look, around);
const pointer = { x: 500, y: 200, vx: 0, vy: 0, inside: true };

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

describe("US-MOT-70 LampRings", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <LampRings data-testid="box">
        <h2>The lamps are lit</h2>
      </LampRings>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(screen.getByRole("heading", { name: "The lamps are lit" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen, in a hidden tab and when paused, and is still with reduced motion", () => {
    const { rerender, unmount } = render(<LampRings data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    rerender(<LampRings paused data-testid="box" />);
    expect(box()).toHaveAttribute("data-paused");
    rerender(<LampRings data-testid="box" />);
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<LampRings data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers at least 2 presets for each motion, the first of all its defaults", () => {
    const named = Object.values(lampRingsPresets).map(
      (preset: Partial<LampRingsLook>) => preset.motion ?? "pulse",
    );
    for (const motion of motions)
      expect(named.filter((one) => one === motion).length, motion).toBeGreaterThanOrEqual(2);
    expect(Object.values(lampRingsPresets)[0]).toEqual({});
    expect(controls.parse({})).toMatchObject(lampRingsDefaults);
  });

  it("lights them in turn, or moves as its prop or its preset says", () => {
    const { rerender } = render(<LampRings data-testid="box" />);
    const shown = () => screen.getByTestId("box").dataset.motion;
    expect(shown()).toBe("pulse");
    rerender(<LampRings preset="moon-halo" data-testid="box" />);
    expect(shown()).toBe("breathe");
    rerender(<LampRings preset="moon-halo" motion="ripple" data-testid="box" />);
    expect(shown()).toBe("ripple");
    for (const [i, motion] of motions.entries())
      expect(at({ motion }).play(0).uRingMove?.[0]).toBe(i);
  });

  it("gives the playground only the controls each motion uses", () => {
    for (const motion of motions)
      expect(controlsByStyle[motion]?.includes("expansion"), motion).toBe(motion !== "ripple");
    expect(Object.keys(lampRingsHomes)).toEqual([...motions]);
  });

  it("has as many rings as it is told, further apart with more spacing", () => {
    const form = (look: Partial<LampRingsLook>) => at(look).play(0).uRingForm ?? [];
    expect(form({ count: 9 })[0]).toBe(9);
    expect(form({ spacing: 1 })[3]).toBeGreaterThan((form({ spacing: 0.1 })[3] ?? 0) * 2);
    expect(form({ radius: 1 })[2]).toBeGreaterThan((form({ radius: 0 })[2] ?? 0) * 2);
  });

  it("turns, and the other way with a spin below 0", () => {
    const turned = (spin: number) => {
      const { play } = at({ spin });
      const from = play(0).uRingTurn?.[0] ?? 0;
      return (play(1).uRingTurn?.[0] ?? 0) - from;
    };
    expect(turned(0)).toBe(0);
    expect(turned(1)).toBeGreaterThan(0.2);
    expect(turned(-1)).toBeCloseTo(-turned(1));
  });

  it("opens one ring after another, or is there from the start", () => {
    const { play } = at();
    const opened = play(0.4).uRingOpen?.[0] ?? 0;
    expect(opened).toBeGreaterThan(1);
    expect(opened).toBeLessThan(3);
    expect(play(2).uRingOpen?.[0]).toBeGreaterThan(6);
    expect(at({ entrance: false }).play(0).uRingOpen?.[0]).toBeGreaterThan(12);
  });

  it("answers the pointer only when asked to, and a click either way", () => {
    expect(at({}, { pointer }).play(1).uPointer?.[2]).toBe(0);
    const here = at({ followPointer: true }, { pointer });
    const touched = here.play(1).uPointer ?? [];
    expect(touched[0]).toBeCloseTo(1.25, 1);
    expect(touched[2]).toBeGreaterThan(0.9);
    here.scene.pointer = { ...pointer, inside: false };
    expect(here.play(4).uPointer?.[2]).toBeLessThan(0.01);
    const sent = at();
    sent.painter.press?.(400, 100, sent.scene);
    expect(sent.play(0.4).uKnocks?.[0]).toBeCloseTo(0.4);
    expect(sent.play(4).uKnocks).toEqual([0, 0, 0]);
    const off = at({ clickEffect: false });
    off.painter.press?.(400, 100, off.scene);
    expect(off.play(0.4).uKnocks).toEqual([0, 0, 0]);
  });

  it("holds one still frame with reduced motion", () => {
    for (const motion of motions) {
      const { play } = at({ motion, followPointer: true, spin: 1 }, { still: true, pointer });
      const first = structuredClone(play(0.02));
      expect(first.uPointer?.[2]).toBe(0);
      expect(first.uRingOpen?.[0]).toBeGreaterThan(12);
      expect(play(3)).toEqual(first);
    }
  });

  it("draws in new colours when the theme changes", () => {
    const { scene, play } = at();
    scene.palette.colors[2] = [255, 0, 0];
    expect(play(0).uColors?.slice(6, 9)).toEqual([1, 0, 0]);
  });

  it("shows a still version in the same colours without WebGL2, and logs nothing", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const error = vi.spyOn(console, "error");
    render(<LampRings color2="chart-5" data-testid="box" />);
    const box = screen.getByTestId("box");
    act(() => observeScreen.show(box));
    await waitFor(() => expect(box.querySelector("[data-fallback]")).not.toBeNull());
    expect(box.querySelector("canvas")).toBeNull();
    expect(box.querySelector("[data-fallback]")?.getAttribute("style")).toContain("--chart-5");
    expect(error).not.toHaveBeenCalled();
  });
});
