import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import type { CreatePainter } from "../../lib/background/background";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { shaderAt } from "../../test/gl";

import { EmberField } from ".";
import { controls } from "./controls";
import { createCurrents } from "./ember-field-currents.engine";
import { createScreen } from "./ember-field-screen.engine";
import { createSwirl } from "./ember-field-swirl.engine";
import { createWave } from "./ember-field-wave.engine";
import { controlsByStyle, screenControls } from "./looks";
import { emberFieldHomes, emberFieldPresets } from "./presets";
import { type EmberFieldLook, emberFieldColorCount, emberFieldDefaults } from "./styles";

type Style = EmberFieldLook["style"];
const engines: Record<Style, CreatePainter<EmberFieldLook>> = {
  wave: createWave,
  swirl: createSwirl,
  screen: createScreen,
  currents: createCurrents,
};
const styles = Object.keys(engines) as Style[];
const at = (
  style: Style,
  look: Partial<EmberFieldLook> = {},
  around: Parameters<typeof shaderAt<EmberFieldLook>>[3] = {},
) =>
  shaderAt<EmberFieldLook>(
    engines[style],
    controls,
    { ...(emberFieldPresets[emberFieldHomes[style]] as Partial<EmberFieldLook>), style, ...look },
    around,
  );
const pointer = { x: 200, y: 100, vx: 0, vy: 0, inside: true };

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

describe("US-MOT-46 EmberField", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <EmberField data-testid="box">
        <h2>Two weeks of the Margazhi season</h2>
      </EmberField>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(screen.getByRole("heading", { name: "Two weeks of the Margazhi season" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen, in a hidden tab and when paused, and is still with reduced motion", () => {
    const { rerender, unmount } = render(<EmberField data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    rerender(<EmberField paused data-testid="box" />);
    expect(box()).toHaveAttribute("data-paused");
    rerender(<EmberField data-testid="box" />);
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<EmberField data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers at least 2 presets for each style, the first of all its defaults", () => {
    const named = Object.values(emberFieldPresets).map(
      (preset: Partial<EmberFieldLook>) => preset.style ?? "wave",
    );
    for (const style of styles) {
      expect(named.filter((one) => one === style).length, style).toBeGreaterThanOrEqual(2);
      const home: Partial<EmberFieldLook> = emberFieldPresets[emberFieldHomes[style]];
      expect(home.style ?? "wave").toBe(style);
    }
    expect(Object.values(emberFieldPresets)[0]).toEqual({});
    expect(controls.parse({})).toMatchObject(emberFieldDefaults);
  });

  it("shows the wave, or the style its prop or its preset names", () => {
    const { rerender } = render(<EmberField data-testid="box" />);
    const shown = () => screen.getByTestId("box").dataset.ember;
    expect(shown()).toBe("wave");
    rerender(<EmberField style="swirl" data-testid="box" />);
    expect(shown()).toBe("swirl");
    rerender(<EmberField preset="old-television" data-testid="box" />);
    expect(shown()).toBe("screen");
    rerender(<EmberField preset="old-television" style="currents" data-testid="box" />);
    expect(shown()).toBe("currents");
  });

  it("gives the playground only the controls each style uses", () => {
    const own: Record<Style, string[]> = {
      wave: ["thickness", "core", "bend1", "bend2", "speed2", "opposite", "zoom", "angle"],
      swirl: ["contrast", "lighting", "swirl", "turn", "detail", "offsetX", "pixelSize"],
      screen: ["waveHeight", "waveCount", "tones", "columns"],
      currents: ["bend", "detail", "contrast", "angle"],
    };
    for (const style of styles)
      for (const prop of own[style]) expect(controlsByStyle[style], style).toContain(prop);
    for (const prop of ["thickness", "pixelSize", "columns", "bend"])
      expect(styles.filter((style) => controlsByStyle[style]?.includes(prop))).toHaveLength(1);
    for (const style of styles)
      for (const prop of ["brightness", "glow", "opacity", "grain", "seed", ...screenControls])
        expect(controlsByStyle[style], style).toContain(prop);
    // That style is always on the screen, so it has no finish to choose.
    expect(styles.filter((style) => controlsByStyle[style]?.includes("finish"))).toEqual([
      "wave",
      "swirl",
      "currents",
    ]);
  });

  it("wave: draws two ribbons, what is behind first and what is in front over it", () => {
    const { play, log } = at("wave");
    play(0.1);
    expect(log.instances).toBe(4);
  });

  it("screen: is as many square blocks across as asked", () => {
    const { play, log } = at("screen");
    const grid = play(0.1).uGrid ?? [];
    expect(grid).toEqual([80, 40, 1]);
    expect(log.uniforms.uGlass?.[3]).toBe(1);
    expect(at("screen", { columns: 40 }).play(0.1).uGrid).toEqual([40, 20, 1]);
  });

  it("puts any style on the old screen, whose lines never move", () => {
    for (const style of styles) {
      const { play } = at(style, { finish: "crt" });
      const first = play(0.1);
      expect(first.uGlass?.[3], style).toBe(1);
      expect(first.uLines?.[0]).toBeGreaterThan(0);
      const lines = [...(first.uLines ?? [])];
      expect(play(3).uLines).toEqual(lines);
    }
  });

  it("leaves an afterglow on the screen as it moves, and none in a still frame", () => {
    const keep = (look: Partial<EmberFieldLook>, around = {}) => {
      const { play } = at("wave", { finish: "crt", ...look }, around);
      play(0.02);
      return play(0.02).uKeep?.[0];
    };
    expect(keep({ afterglow: 1 })).toBeGreaterThan(keep({ afterglow: 0.3 }) ?? 1);
    expect(keep({ afterglow: 0 })).toBeUndefined();
    expect(keep({ afterglow: 1 }, { still: true })).toBe(0);
  });

  it("screen: a click changes the channel, at most once a second", () => {
    const { painter, scene, play } = at("screen");
    const click = () => painter.press?.(400, 100, scene);
    const channel = () => play(0.02).uForm?.[3];
    play(2);
    expect(channel()).toBe(0);
    click();
    // It rolls through static, and the next picture is in place half way.
    let most = 0;
    // Static never goes on glowing, as that would light the whole screen.
    let dark = 1;
    for (let frame = 0; frame < 8; frame++) {
      const { uSwap, uKeep } = play(0.1);
      most = Math.max(most, uSwap?.[1] ?? 0);
      dark = Math.min(dark, uKeep?.[0] ?? 1);
    }
    expect(most).toBeGreaterThan(0.9);
    expect(dark).toBe(0);
    expect(channel()).toBe(1);
    click();
    play(0.6);
    expect(channel()).toBe(1);
    click();
    for (let frame = 0; frame < 12; frame++) play(0.1);
    expect(channel()).toBe(2);
    expect(play(0.1).uSwap).toEqual([1, 0]);
  });

  it("uses as many colours as the style has, and leaves out the transparent ones", () => {
    const all = {
      color: "chart-1",
      color2: "chart-2",
      color3: "chart-3",
      color4: "chart-4",
      color5: "chart-5",
    } as const;
    for (const style of styles) {
      expect(at(style, all).play(0.02).uCount).toEqual([emberFieldColorCount[style]]);
      const one = { color2: "transparent", color3: "transparent", color4: "transparent" } as const;
      expect(at(style, { ...one, color5: "transparent" }).play(0.02).uCount).toEqual([1]);
    }
  });

  it("draws in new colours when the theme changes", () => {
    const { scene, play } = at("wave");
    expect(play(0).uColors?.slice(0, 3)).not.toEqual([1, 0, 0]);
    scene.palette.colors[0] = [255, 0, 0];
    expect(play(0).uColors?.slice(0, 3)).toEqual([1, 0, 0]);
  });

  it("shows a still version in the same colours without WebGL2, and logs nothing", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const error = vi.spyOn(console, "error");
    for (const style of styles) {
      const { unmount } = render(<EmberField style={style} color="accent" data-testid="box" />);
      const box = screen.getByTestId("box");
      act(() => observeScreen.show(box));
      await waitFor(() => expect(box.querySelector("[data-fallback]")).not.toBeNull());
      expect(box.querySelector("canvas")).toBeNull();
      expect(box.querySelector("[data-fallback]")?.getAttribute("style")).toContain(
        "var(--accent)",
      );
      unmount();
    }
    expect(error).not.toHaveBeenCalled();
  });

  for (const style of styles) {
    it(`${style}: answers the pointer and a click where they are, and eases back`, () => {
      const here = at(style, {}, { pointer });
      const touched = here.play(1).uPointer ?? [];
      expect(touched[0]).toBeCloseTo(0.5, 1);
      expect(touched[1]).toBeCloseTo(0.25, 1);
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
      expect(first.uDraw).toEqual([1]);
      expect(play(3)).toEqual(first);
    });

    it(`${style}: comes in once, or is there from the start`, () => {
      const { play } = at(style);
      const early = play(0.1).uDraw?.[0] ?? 1;
      expect(early).toBeLessThan(0.5);
      expect(play(4).uDraw).toEqual([1]);
      expect(at(style, { entrance: false }).play(0).uDraw).toEqual([1]);
    });
  }
});
