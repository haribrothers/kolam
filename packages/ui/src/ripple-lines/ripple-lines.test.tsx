import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import type { CreatePainter } from "../../lib/background/background";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { shaderAt } from "../../test/gl";

import { RippleLines } from ".";
import { controls } from "./controls";
import { controlsByMode } from "./looks";
import { rippleLinesHomes, rippleLinesPresets } from "./presets";
import { createFloat } from "./ripple-lines-float.engine";
import { createSwell } from "./ripple-lines-swell.engine";
import {
  type RippleLinesLook,
  rippleLinesColors,
  rippleLinesDefaults,
  rippleLinesStill,
} from "./styles";

type Style = RippleLinesLook["mode"];
const engines: Record<Style, CreatePainter<RippleLinesLook>> = {
  swell: createSwell,
  float: createFloat,
};
const styles = Object.keys(engines) as Style[];
/** The look a style opens with: its own preset over the defaults. */
const home = (style: Style): RippleLinesLook => ({
  ...rippleLinesDefaults,
  ...(rippleLinesPresets[rippleLinesHomes[style]] as Partial<RippleLinesLook>),
  mode: style,
});
const at = (
  style: Style,
  look: Partial<RippleLinesLook> = {},
  around: Parameters<typeof shaderAt<RippleLinesLook>>[3] = {},
) => shaderAt<RippleLinesLook>(engines[style], controls, { ...home(style), ...look }, around);
/** Draws every frame for some seconds, as a screen does. */
const run = (here: ReturnType<typeof at>, seconds: number) => {
  for (let i = 0; i < seconds * 50; i++) here.play(0.02);
};
const pointer = { x: 200, y: 100, vx: 0, vy: 0, inside: true };

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

describe("US-MOT-28 RippleLines", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <RippleLines data-testid="box">
        <h2>Learn the veena</h2>
      </RippleLines>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(screen.getByRole("heading", { name: "Learn the veena" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen, in a hidden tab and when paused, and is still with reduced motion", () => {
    const { rerender, unmount } = render(<RippleLines data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    rerender(<RippleLines paused data-testid="box" />);
    expect(box()).toHaveAttribute("data-paused");
    rerender(<RippleLines data-testid="box" />);
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<RippleLines data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers at least 2 presets for each mode, the first of all its defaults", () => {
    const named = Object.values(rippleLinesPresets).map(
      (preset: Partial<RippleLinesLook>) => preset.mode ?? "swell",
    );
    for (const style of styles) {
      expect(named.filter((one) => one === style).length, style).toBeGreaterThanOrEqual(2);
      const first: Partial<RippleLinesLook> = rippleLinesPresets[rippleLinesHomes[style]];
      expect(first.mode ?? "swell").toBe(style);
    }
    expect(Object.values(rippleLinesPresets)[0]).toEqual({});
    expect(controls.parse({})).toMatchObject(rippleLinesDefaults);
  });

  it("shows its first mode, or the one its prop or its preset names", () => {
    const { rerender } = render(<RippleLines data-testid="box" />);
    const shown = () => screen.getByTestId("box").getAttribute("data-lines");
    expect(shown()).toBe("swell");
    for (const style of styles) {
      rerender(<RippleLines mode={style} data-testid="box" />);
      expect(shown()).toBe(style);
      rerender(<RippleLines preset={rippleLinesHomes[style]} data-testid="box" />);
      expect(shown()).toBe(style);
    }
    rerender(<RippleLines preset="kite-tails" mode="swell" data-testid="box" />);
    expect(shown()).toBe("swell");
  });

  it("gives the playground only the controls each mode uses", () => {
    const ribbons = [
      "bands",
      "linesEach",
      "lineGap",
      "depthBlur",
      "bendStrength",
      "tilt",
      "spread",
    ];
    expect(controlsByMode.swell).toContain("lines");
    expect(controlsByMode.float).not.toContain("lines");
    for (const name of [...ribbons, "lean"]) {
      expect(controlsByMode.float, name).toContain(name);
      expect(controlsByMode.swell, name).not.toContain(name);
    }
    for (const mode of styles)
      for (const shared of ["angle", "waveHeight", "highlight", "scan", "quality", "clickEffect"])
        expect(controlsByMode[mode], mode).toContain(shared);
  });

  it("uses theme colours, or the project's own", () => {
    for (const style of styles) {
      const colors = rippleLinesColors(home(style));
      expect(colors, style).toHaveLength(3);
      for (const color of colors) expect(color).toMatch(/^var\(--/);
      expect(rippleLinesColors({ ...home(style), color: "#0f6" })).toContain("#0f6");
    }
  });

  it("shows a still version without WebGL2, different for each mode, and logs nothing", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const error = vi.spyOn(console, "error");
    const warn = vi.spyOn(console, "warn");
    for (const style of styles) {
      const { unmount } = render(<RippleLines mode={style} data-testid="box" />);
      const box = screen.getByTestId("box");
      act(() => observeScreen.show(box));
      await waitFor(() => expect(box.querySelector("[data-fallback]")).not.toBeNull());
      expect(box.querySelector("canvas")).toBeNull();
      unmount();
    }
    const still = styles.map((style) => rippleLinesStill(home(style)).backgroundImage);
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

  it("draws about 72 lines that swell, and three ribbons of ten", () => {
    const swell = at("swell");
    swell.play(0.02);
    expect(swell.log.instances).toBe(72);
    const float = at("float");
    float.play(0.02);
    expect(float.log.instances).toBe(30);
    const own = at("float", { bands: 2, linesEach: 7 });
    own.play(0.02);
    expect(own.log.instances).toBe(14);
  });

  it("never sets lines closer than the eye can part them", () => {
    const { play, log } = at("swell", { lines: 160, angle: 0 });
    play(0.02);
    expect(log.instances).toBeLessThanOrEqual(400 / 6 + 1);
  });

  it("lets a moving pointer drag the threads along, which then wobble back to rest", () => {
    const curtain = rippleLinesPresets["thread-curtain"];
    const here = at("swell", curtain, { pointer: { ...pointer } });
    const furthest = () => Math.max(...here.log.numbers.map(Math.abs));
    run(here, 1);
    expect(furthest()).toBeLessThan(0.001);
    for (let x = 200; x <= 500; x += 20) {
      here.scene.pointer.x = x;
      here.play(0.02);
    }
    const dragged = furthest();
    expect(dragged).toBeGreaterThan(0.02);
    // The threads it passed lean the way it went.
    const across = here.log.numbers.filter((_, i) => i % 2 === 0);
    expect(Math.max(...across)).toBeGreaterThan(-Math.min(...across));
    run(here, 8);
    expect(furthest()).toBeLessThan(dragged / 20);
  });

  it("opens once, by itself, unless told not to", () => {
    for (const mode of styles) {
      const opening = at(mode);
      const open = () => opening.play(0.6).uShine?.[3] ?? 0;
      const [first, second] = [open(), open()];
      expect(first).toBeGreaterThan(0);
      expect(first).toBeLessThan(second);
      expect(opening.play(2).uShine?.[3]).toBe(1);
      expect(at(mode, { entrance: false }).play(0.02).uShine?.[3]).toBe(1);
    }
  });
});
