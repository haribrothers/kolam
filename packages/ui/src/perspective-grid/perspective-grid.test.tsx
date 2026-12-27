import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import type { CreatePainter } from "../../lib/background/background";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { shaderAt } from "../../test/gl";

import { PerspectiveGrid } from ".";
import { controls } from "./controls";
import { controlsByShape, scanControls } from "./looks";
import { createFloor } from "./perspective-grid-floor.engine";
import { createRoom } from "./perspective-grid-room.engine";
import { perspectiveGridHomes, perspectiveGridPresets } from "./presets";
import {
  type PerspectiveGridLook,
  perspectiveGridColors,
  perspectiveGridDefaults,
  perspectiveGridStill,
} from "./styles";

type Style = PerspectiveGridLook["shape"];
const engines: Record<Style, CreatePainter<PerspectiveGridLook>> = {
  floor: createFloor,
  room: createRoom,
};
const styles = Object.keys(engines) as Style[];
/** The look a style opens with: its own preset over the defaults. */
const home = (style: Style): PerspectiveGridLook => ({
  ...perspectiveGridDefaults,
  ...(perspectiveGridPresets[perspectiveGridHomes[style]] as Partial<PerspectiveGridLook>),
  shape: style,
});
const at = (
  style: Style,
  look: Partial<PerspectiveGridLook> = {},
  around: Parameters<typeof shaderAt<PerspectiveGridLook>>[3] = {},
) => shaderAt<PerspectiveGridLook>(engines[style], controls, { ...home(style), ...look }, around);
const pointer = { x: 200, y: 100, vx: 0, vy: 0, inside: true };

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

describe("US-MOT-28 PerspectiveGrid", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <PerspectiveGrid data-testid="box">
        <h2>Two days in Chennai</h2>
      </PerspectiveGrid>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(screen.getByRole("heading", { name: "Two days in Chennai" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen, in a hidden tab and when paused, and is still with reduced motion", () => {
    const { rerender, unmount } = render(<PerspectiveGrid data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    rerender(<PerspectiveGrid paused data-testid="box" />);
    expect(box()).toHaveAttribute("data-paused");
    rerender(<PerspectiveGrid data-testid="box" />);
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<PerspectiveGrid data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers at least 2 presets for each shape, the first of all its defaults", () => {
    const named = Object.values(perspectiveGridPresets).map(
      (preset: Partial<PerspectiveGridLook>) => preset.shape ?? "floor",
    );
    for (const style of styles) {
      expect(named.filter((one) => one === style).length, style).toBeGreaterThanOrEqual(2);
      const first: Partial<PerspectiveGridLook> =
        perspectiveGridPresets[perspectiveGridHomes[style]];
      expect(first.shape ?? "floor").toBe(style);
    }
    expect(Object.values(perspectiveGridPresets)[0]).toEqual({});
    expect(controls.parse({})).toMatchObject(perspectiveGridDefaults);
  });

  it("shows its first shape, or the one its prop or its preset names", () => {
    const { rerender } = render(<PerspectiveGrid data-testid="box" />);
    const shown = () => screen.getByTestId("box").getAttribute("data-shape");
    expect(shown()).toBe("floor");
    for (const style of styles) {
      rerender(<PerspectiveGrid shape={style} data-testid="box" />);
      expect(shown()).toBe(style);
      rerender(<PerspectiveGrid preset={perspectiveGridHomes[style]} data-testid="box" />);
      expect(shown()).toBe(style);
    }
    rerender(<PerspectiveGrid preset="lamp-gallery" shape="floor" data-testid="box" />);
    expect(shown()).toBe("floor");
  });

  it("gives the playground only the controls each shape uses", () => {
    expect(controlsByShape.floor).toContain("horizon");
    expect(controlsByShape.room).not.toContain("horizon");
    for (const shape of styles)
      for (const shared of ["cells", "depth", "reflection", "scan", ...scanControls, "clickStyle"])
        expect(controlsByShape[shape], shape).toContain(shared);
  });

  it("uses theme colours, or the project's own", () => {
    for (const style of styles) {
      const colors = perspectiveGridColors(home(style));
      expect(colors, style).toHaveLength(3);
      for (const color of colors) expect(color).toMatch(/^var\(--/);
      expect(perspectiveGridColors({ ...home(style), color: "#0f6" })).toContain("#0f6");
    }
  });

  it("shows a still version without WebGL2, different for each shape, and logs nothing", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const error = vi.spyOn(console, "error");
    const warn = vi.spyOn(console, "warn");
    for (const style of styles) {
      const { unmount } = render(<PerspectiveGrid shape={style} data-testid="box" />);
      const box = screen.getByTestId("box");
      act(() => observeScreen.show(box));
      await waitFor(() => expect(box.querySelector("[data-fallback]")).not.toBeNull());
      expect(box.querySelector("canvas")).toBeNull();
      unmount();
    }
    const still = styles.map((style) => perspectiveGridStill(home(style)).backgroundImage);
    expect(new Set(still).size).toBe(styles.length);
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  for (const style of styles) {
    it(`${style}: answers the pointer and a click where they are, and eases back`, () => {
      const here = at(style, {}, { pointer });
      const touched = here.play(1).uPointer ?? [];
      expect(touched[0]).toBeCloseTo(0.5, 1);
      expect(touched[1]).toBeCloseTo(0.25, 1);
      expect(touched[2]).toBeGreaterThan(0.9);
      here.painter.press?.(400, 100, here.scene);
      expect(here.play(0.4).uWaves?.[2]).toBeGreaterThan(0);
      here.scene.pointer = { ...pointer, inside: false };
      const after = here.play(8);
      expect(after.uPointer?.[2]).toBeLessThan(0.01);
      expect(after.uWaves?.every((value) => value === 0)).toBe(true);
    });

    it(`${style}: leaves the pointer and the click alone when told to`, () => {
      const here = at(style, { followPointer: false, clickEffect: false }, { pointer });
      expect(here.play(1).uPointer?.[2]).toBe(0);
      here.painter.press?.(400, 100, here.scene);
      expect(here.play(0.4).uWaves?.every((value) => value === 0)).toBe(true);
    });

    it(`${style}: holds one still frame with reduced motion, whole`, () => {
      const { play, log } = at(style, {}, { still: true, pointer });
      const first = structuredClone(play(0.02));
      const numbers = [...log.numbers];
      expect(first.uPointer?.[2]).toBe(0);
      expect(play(3)).toEqual(first);
      expect([...log.numbers]).toEqual(numbers);
    });
  }

  it("scans a room by itself, every few seconds, and a floor only when told to", () => {
    const strength = (shape: Style, look: Partial<PerspectiveGridLook> = {}) => {
      const { play } = at(shape, look);
      return Array.from({ length: 80 }, () => play(0.1).uScan?.[1] ?? 0);
    };
    const room = strength("room");
    expect(Math.max(...room)).toBeGreaterThan(0.9);
    // Between two runs it waits, unseen.
    expect(room.filter((on) => on === 0).length).toBeGreaterThan(5);
    expect(Math.max(...strength("floor"))).toBe(0);
    expect(Math.max(...strength("floor", { scan: true }))).toBeGreaterThan(0.9);
    expect(Math.max(...strength("room", { scan: false }))).toBe(0);
  });

  it("runs the light to the far end, to the near one, or both in turn", () => {
    const ways = (scanTo: PerspectiveGridLook["scanTo"]) => {
      const { play } = at("room", { scanTo, scanTime: 2, scanPause: 0.5 });
      const places = Array.from({ length: 50 }, () => [...(play(0.1).uScan ?? [])]);
      return new Set(
        places.flatMap(([place = 0, on = 0], i) =>
          i > 0 && on > 0.8 ? [Math.sign(place - (places[i - 1]?.[0] ?? 0))] : [],
        ),
      );
    };
    expect([...ways("far")]).toEqual([1]);
    expect([...ways("near")]).toEqual([-1]);
    expect(ways("both").size).toBe(2);
  });

  it("sends a ring, a scan or nothing on a click", () => {
    const clicked = (clickStyle: PerspectiveGridLook["clickStyle"]) => {
      const { play, painter, scene } = at("room", { clickStyle, scan: false });
      play(0.1);
      painter.press?.(400, 100, scene);
      const { uWaves = [], uScan = [] } = play(0.6);
      return [uWaves.some((value) => value !== 0), (uScan[3] ?? 0) > 0];
    };
    expect(clicked("ring")).toEqual([true, false]);
    expect(clicked("scan")).toEqual([false, true]);
    expect(clicked("none")).toEqual([false, false]);
  });

  it("opens once, by itself, unless told not to", () => {
    for (const shape of styles) {
      const opening = at(shape);
      const open = () => opening.play(0.5).uMore?.[3] ?? 0;
      const [first, second] = [open(), open()];
      expect(first).toBeGreaterThan(0);
      expect(first).toBeLessThan(second);
      expect(opening.play(2).uMore?.[3]).toBe(1);
      expect(at(shape, { entrance: false }).play(0.02).uMore?.[3]).toBe(1);
    }
  });
});
