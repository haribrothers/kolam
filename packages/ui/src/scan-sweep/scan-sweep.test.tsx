import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import type { CreatePainter } from "../../lib/background/background";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { shaderAt } from "../../test/gl";

import { ScanSweep } from ".";
import { controls } from "./controls";
import { controlsByStyle } from "./looks";
import { scanSweepHomes, scanSweepPresets } from "./presets";
import { createLines } from "./scan-sweep-lines.engine";
import { createRound } from "./scan-sweep-round.engine";
import { type ScanSweepLook, scanSweepDefaults } from "./styles";

type Style = ScanSweepLook["style"];
const engines: Record<Style, CreatePainter<ScanSweepLook>> = {
  round: createRound,
  lines: createLines,
};
const styles = Object.keys(engines) as Style[];
const at = (
  style: Style,
  look: Partial<ScanSweepLook> = {},
  around: Parameters<typeof shaderAt<ScanSweepLook>>[3] = {},
) =>
  shaderAt<ScanSweepLook>(
    engines[style],
    controls,
    { points: [], ...scanSweepPresets[scanSweepHomes[style]], style, ...look },
    around,
  );
const pointer = { x: 500, y: 200, vx: 0, vy: 0, inside: true };

/** The contacts on the dial: where each is, seconds since it was found, and how much it shows. */
const spots = (uniforms: Record<string, number[]>) =>
  Array.from({ length: (uniforms.uSpots?.length ?? 0) / 4 }, (_, i) =>
    (uniforms.uSpots ?? []).slice(i * 4, i * 4 + 4),
  ).filter((spot) => (spot[3] ?? 0) > 0) as [number, number, number, number][];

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

  it("stops off screen, in a hidden tab and when paused, and is still with reduced motion", () => {
    const { rerender, unmount } = render(<ScanSweep data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    rerender(<ScanSweep paused data-testid="box" />);
    expect(box()).toHaveAttribute("data-paused");
    rerender(<ScanSweep data-testid="box" />);
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<ScanSweep data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers at least 3 presets for each style, the first of all its defaults", () => {
    const named = Object.values(scanSweepPresets).map(
      (preset: Partial<ScanSweepLook>) => preset.style ?? "round",
    );
    for (const style of styles)
      expect(named.filter((one) => one === style).length, style).toBeGreaterThanOrEqual(3);
    expect(Object.values(scanSweepPresets)[0]).toEqual({});
    const { points: _, ...plain } = scanSweepDefaults;
    expect(controls.parse({})).toMatchObject(plain);
  });

  it("shows the dial, or the style its prop or its preset names", () => {
    const { rerender } = render(<ScanSweep data-testid="box" />);
    const shown = () => screen.getByTestId("box").dataset.scan;
    expect(shown()).toBe("round");
    rerender(<ScanSweep preset="monsoon-rain" data-testid="box" />);
    expect(shown()).toBe("lines");
    rerender(<ScanSweep preset="monsoon-rain" style="round" data-testid="box" />);
    expect(shown()).toBe("round");
  });

  it("gives the playground only the controls each style uses", () => {
    const own: Record<Style, string[]> = {
      round:
        "mode rings spokes ticks gridOpacity tilt centerX centerY contacts clutter pointSize".split(
          " ",
        ),
      lines:
        "direction scanSpeed scanGap waveCount waveHeight density fringe screenLines pointerEffect".split(
          " ",
        ),
    };
    for (const [style, other] of [
      ["round", "lines"],
      ["lines", "round"],
    ] as const) {
      for (const prop of [...own[style], "color3", "trail", "scale", "lineWidth", "clickEffect"])
        expect(controlsByStyle[style], style).toContain(prop);
      for (const prop of own[other]) expect(controlsByStyle[style], style).not.toContain(prop);
    }
  });

  it("sweeps once every 4 s, and the other way with a speed below 0", () => {
    const { play } = at("round", { entrance: false });
    const start = play(0).uArm?.[0] ?? 0;
    const turned = (play(1).uArm?.[0] ?? 0) - start;
    expect(turned).toBeCloseTo(Math.PI / 2, 1);
    expect(play(3).uArm?.[0]).toBeCloseTo(start, 1);
    expect(at("round", { speed: -1 }).play(0.1).uArm?.[1]).toBe(-1);
  });

  it("finds your own points where they are as the arm passes, once a turn", () => {
    // Straight to the right of the middle, on a box twice as wide as it is high.
    const look = { contacts: 0, entrance: false, points: [{ x: 60, y: 50 }] };
    const { play } = at("round", look);
    const ages: number[] = [];
    for (let step = 0; step < 100; step++) {
      const [spot] = spots(play(0.1));
      expect(spot?.[0]).toBeGreaterThan(0.4);
      expect(spot?.[1]).toBeCloseTo(0);
      ages.push(spot?.[2] ?? 0);
    }
    const found = ages.filter((age, i) => age < (ages[i - 1] ?? 0)).length;
    expect(found).toBeGreaterThanOrEqual(2);
    expect(found).toBeLessThanOrEqual(3);
    expect(Math.max(...ages)).toBeLessThanOrEqual(4.01);
  });

  it("has up to 16 contacts that move, and picks the pointer up as one more", () => {
    const { play, scene } = at("round", { entrance: false });
    const first = spots(play(0.1));
    expect(first).toHaveLength(6);
    const later = spots(play(6));
    expect(later[0]?.slice(0, 2)).not.toEqual(first[0]?.slice(0, 2));
    for (const [x, y] of later) expect(Math.hypot(x, y)).toBeLessThan(1);
    scene.pointer = pointer;
    const hand = spots(play(1)).at(-1) ?? [0, 0, 0, 0];
    expect(spots(play(0))).toHaveLength(7);
    expect(hand[0]).toBeGreaterThan(0.4);
    expect(hand[1]).toBeCloseTo(0);
    expect(at("round", { contacts: 16 }).play(3).uSpots?.length).toBeGreaterThanOrEqual(17 * 4);
  });

  it("finds them with its growing rings in pulse mode", () => {
    const look = { mode: "pulse", contacts: 0, entrance: false } as const;
    const { play } = at("round", { ...look, points: [{ x: 60, y: 50 }] });
    const ages = Array.from({ length: 60 }, () => spots(play(0.1))[0]?.[2] ?? 0);
    expect(play(0).uArm?.[2]).toBe(1);
    expect(Math.min(...ages)).toBeLessThan(0.15);
    expect(ages.filter((age, i) => age < (ages[i - 1] ?? 0)).length).toBeGreaterThanOrEqual(2);
  });

  it("lays the dial back, and the pointer still lands where it is on it", () => {
    const hand = (tilt: number, y: number) => {
      const around = { pointer: { ...pointer, x: 400, y } };
      return spots(at("round", { tilt, contacts: 0, entrance: false }, around).play(1))[0]?.[1];
    };
    expect(hand(60, 200)).toBeCloseTo(0);
    // The floor is seen flat, so the same step on screen is further on the dial, and further still
    // on the far side.
    const [near, far] = [hand(60, 260) ?? 0, hand(60, 140) ?? 0];
    expect(near).toBeGreaterThan((hand(0, 260) ?? 0) * 1.3);
    expect(Math.abs(far)).toBeGreaterThan(near);
  });

  it("lines: draws about seventeen lines, and more when they are denser", () => {
    const drawn = (look: Partial<ScanSweepLook>) => {
      const { play, log } = at("lines", look);
      play(0.1);
      return log.instances;
    };
    expect(drawn({})).toBeGreaterThanOrEqual(12);
    expect(drawn({})).toBeLessThanOrEqual(20);
    expect(drawn({ density: 2 })).toBeGreaterThan(drawn({}) * 1.7);
  });

  it("draws in new colours when the theme changes", () => {
    for (const style of styles) {
      const { scene, play } = at(style);
      scene.palette.colors[1] = [255, 0, 0];
      expect(play(0).uColors?.slice(3, 6)).toEqual([1, 0, 0]);
    }
  });

  it("shows a still version in the same colours without WebGL2, and logs nothing", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const error = vi.spyOn(console, "error");
    for (const preset of ["lighthouse", "temple-gong", "night-tide"] as const) {
      const { unmount } = render(<ScanSweep preset={preset} color2="chart-3" data-testid="box" />);
      const box = screen.getByTestId("box");
      act(() => observeScreen.show(box));
      await waitFor(() => expect(box.querySelector("[data-fallback]")).not.toBeNull());
      expect(box.querySelector("canvas")).toBeNull();
      expect(box.querySelector("[data-fallback]")?.getAttribute("style")).toContain("--chart-3");
      unmount();
    }
    expect(error).not.toHaveBeenCalled();
  });

  for (const style of styles) {
    it(`${style}: answers the pointer and a click where they are, and eases back`, () => {
      const here = at(style, {}, { pointer });
      const touched = here.play(1).uPointer ?? [];
      expect(touched[0]).toBeCloseTo(1.25, 1);
      expect(touched[1]).toBeCloseTo(0.5, 1);
      expect(touched[2]).toBeGreaterThan(0.9);
      here.painter.press?.(400, 100, here.scene);
      expect(here.play(0.4).uWaves?.slice(0, 2)).toEqual([1, 0.25]);
      here.scene.pointer = { ...pointer, inside: false };
      const after = here.play(4);
      expect(after.uPointer?.[2]).toBeLessThan(0.01);
      expect(after.uWaves?.every((value) => value === 0)).toBe(true);
    });

    it(`${style}: holds one still frame with reduced motion`, () => {
      const { play } = at(style, {}, { still: true, pointer });
      const first = structuredClone(play(0.02));
      expect(first.uPointer?.[2]).toBe(0);
      expect(first.uOpen).toEqual([1]);
      expect(play(3)).toEqual(first);
    });

    it(`${style}: opens once, or is there from the start`, () => {
      const { play } = at(style);
      expect(play(0.1).uOpen?.[0] ?? 1).toBeLessThan(0.5);
      expect(play(4).uOpen).toEqual([1]);
      expect(at(style, { entrance: false }).play(0).uOpen).toEqual([1]);
    });
  }
});
