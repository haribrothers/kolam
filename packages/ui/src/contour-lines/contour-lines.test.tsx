import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { shaderAt } from "../../test/gl";

import { ContourLines } from ".";
import { createLandscape } from "./contour-lines-landscape.engine";
import { createMap } from "./contour-lines-map.engine";
import { controls } from "./controls";
import { contourLinesHomes, contourLinesPresets } from "./presets";
import { type ContourLinesLook, contourLinesColors, contourLinesDefaults } from "./styles";
import { controlsByView } from "./views";

const engines = { landscape: createLandscape, map: createMap };
const views = ["landscape", "map"] as const;
type Around = Parameters<typeof shaderAt<ContourLinesLook>>[3];
const at = (
  view: (typeof views)[number],
  look: Partial<ContourLinesLook> = {},
  around: Around = {},
) =>
  shaderAt<ContourLinesLook>(
    engines[view],
    controls,
    { ...contourLinesPresets[contourLinesHomes[view]], view, ...look },
    around,
  );
const pointer = { x: 200, y: 100, vx: 0, vy: 0, inside: true };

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

  it("stops off screen, in a hidden tab and when paused, and is still with reduced motion", () => {
    const { rerender, unmount } = render(<ContourLines data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    rerender(<ContourLines paused data-testid="box" />);
    expect(box()).toHaveAttribute("data-paused");
    rerender(<ContourLines data-testid="box" />);
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<ContourLines data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers 6 presets, the first its defaults, four of them landscapes", () => {
    expect(Object.keys(contourLinesPresets)).toEqual([
      "nilgiri-dawn",
      "tea-slopes",
      "deccan-dusk",
      "ladakh-night",
      "nilgiri-map",
      "river-bed",
    ]);
    const shown = Object.values(contourLinesPresets).map(
      (preset: Partial<ContourLinesLook>) => preset.view ?? "landscape",
    );
    expect(shown.filter((view) => view === "landscape")).toHaveLength(4);
    expect(Object.values(contourLinesPresets)[0]).toEqual({});
    expect(controls.parse({})).toMatchObject(contourLinesDefaults);
  });

  it("shows the landscape, or the view its prop or its preset names", () => {
    const { rerender } = render(<ContourLines data-testid="box" />);
    const view = () => screen.getByTestId("box").dataset.view;
    expect(view()).toBe("landscape");
    rerender(<ContourLines view="map" data-testid="box" />);
    expect(view()).toBe("map");
    rerender(<ContourLines preset="river-bed" data-testid="box" />);
    expect(view()).toBe("map");
    rerender(<ContourLines preset="river-bed" view="landscape" data-testid="box" />);
    expect(view()).toBe("landscape");
  });

  it("gives the playground only the controls each view uses", () => {
    expect(controlsByView.landscape).toContain("elevation");
    expect(controlsByView.map).not.toContain("elevation");
    expect(controlsByView.map).toContain("lines");
  });

  it("shows a still SVG in both its colours without WebGL2, and logs nothing", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const error = vi.spyOn(console, "error");
    const warn = vi.spyOn(console, "warn");
    for (const view of views) {
      const { unmount } = render(<ContourLines view={view} data-testid="box" />);
      const box = screen.getByTestId("box");
      act(() => observeScreen.show(box));
      await waitFor(() => expect(box.querySelector("[data-fallback]")).not.toBeNull());
      expect(box.querySelector("canvas")).toBeNull();
      const lines = box.querySelectorAll("svg[data-fallback] path");
      expect(lines).toHaveLength(view === "map" ? 63 : 56);
      expect(lines[0]?.getAttribute("stroke")).toMatch(/var\(--.*var\(--/);
      unmount();
    }
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  it("draws land that drifts toward the viewer and changes shape, its number of lines told", () => {
    const { play } = at("landscape", { heading: "toward" });
    const first = { ...play(0.1) };
    const later = { ...play(2) };
    expect(later.uDrift?.[1] ?? 0).toBeGreaterThan(first.uDrift?.[1] ?? 0);
    expect(later.uTime).not.toEqual(first.uTime);
    expect(later.uLines?.[0]).toBe(24);
    expect(at("landscape", { heading: "away" }).play(1).uDrift?.[1]).toBeLessThan(0);
    expect(at("landscape", { lines: 60 }).play(0.1).uLines?.[0]).toBe(60);
  });

  it("looks down on the land at 32 degrees, so it fills the box with no band of sky", () => {
    const angle = (32 * Math.PI) / 180;
    const { uView = [], uForm = [] } = at("landscape").play(0.1);
    expect(uView[1]).toBeCloseTo(Math.sin(angle));
    expect(uView[2]).toBeCloseTo(Math.cos(angle));
    // The land runs from below the foot of the box, at -0.5, to above its top, at 0.5.
    expect(uForm[2]).toBeLessThan(-0.5);
    expect(uForm[3]).toBeGreaterThan(0.5);
    expect(at("landscape", { tilt: 5 }).play(0.1).uForm?.[3]).toBeLessThan(0.3);
  });

  it("draws its lines in one colour, and tints the high ones where color2 is set", () => {
    const { color, color2 } = contourLinesDefaults;
    expect([color, color2]).toEqual(["accent", "transparent"]);
    expect(contourLinesColors(contourLinesDefaults)).toEqual(["var(--accent)", "var(--accent)"]);
    const tinted = contourLinesColors({ ...contourLinesDefaults, color2: "chart-4" });
    expect(tinted[1]).toContain("--chart-4");
  });

  it("slips through its lines with glitch, no more than 3 times a second", () => {
    for (const view of views) {
      const slipped = (look: Partial<ContourLinesLook>, still = false) => {
        const { play } = at(view, look, { still });
        let [before, count] = [0, 0];
        for (let step = 0; step < 500; step++) {
          const now = play(0.02).uBands?.[2] ?? 0;
          if (now !== 0 && before === 0) count++;
          before = now;
        }
        return count;
      };
      const often = slipped({ glitch: 1 });
      expect(often).toBeGreaterThan(4);
      expect(often).toBeLessThanOrEqual(30);
      expect(slipped({})).toBe(0);
      expect(slipped({ glitch: 1 }, true)).toBe(0);
    }
  });

  for (const view of views) {
    it(`${view}: follows the pointer with a trail, and eases back when it leaves`, () => {
      const here = at(view, {}, { pointer });
      const touched = here.play(1).uPointer ?? [];
      expect(touched[0]).toBeCloseTo(0.5, 1);
      expect(touched[1]).toBeCloseTo(0.25, 1);
      expect(touched[2]).toBeGreaterThan(0.9);
      here.scene.pointer = { ...pointer, x: 600 };
      expect(here.play(0.2).uTrail?.[2]).toBeGreaterThan(0);
      here.scene.pointer = { ...pointer, inside: false };
      expect(here.play(3).uPointer?.[2]).toBeLessThan(0.01);
      expect(at(view, { followPointer: false }, { pointer }).play(1).uPointer?.[2]).toBe(0);
    });

    it(`${view}: a click sends one wave from where it was, and quick clicks don't pile up`, () => {
      const { painter, scene, play } = at(view);
      play(0.1);
      painter.press?.(400, 100, scene);
      painter.press?.(500, 100, scene);
      const waves = play(0.5).uWaves ?? [];
      expect(waves.slice(0, 2)).toEqual([1, 0.25]);
      expect(waves[2]).toBeCloseTo(0.5, 1);
      expect(waves[5]).toBe(0);
      expect(play(4).uWaves?.every((value) => value === 0)).toBe(true);
      const off = at(view, { clickEffect: false });
      off.painter.press?.(400, 100, off.scene);
      expect(off.play(0.2).uWaves?.[2]).toBe(0);
    });

    it(`${view}: shows every line from the start, still, with reduced motion`, () => {
      const { play } = at(view, {}, { still: true, pointer });
      const first = structuredClone(play(0.02));
      expect(first.uDraw).toEqual([1]);
      expect(first.uPointer?.[2]).toBe(0);
      expect(play(3)).toEqual(first);
    });
  }

  it("draws its lines on with the trace duration, unless the entrance is off", () => {
    const { play } = at("map");
    const some = play(0.4).uDraw?.[0] ?? 0;
    expect(some).toBeGreaterThan(0);
    expect(some).toBeLessThan(1);
    expect(play(0.4).uDraw?.[0]).toBeGreaterThan(some);
    expect(play(2).uDraw?.[0]).toBe(1);
    expect(at("map", { entrance: false }).play(0.02).uDraw?.[0]).toBe(1);
  });
});
