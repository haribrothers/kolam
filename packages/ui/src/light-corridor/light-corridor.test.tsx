import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import type { CreatePainter } from "../../lib/background/background";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { shaderAt } from "../../test/gl";

import { LightCorridor } from ".";
import { controls } from "./controls";
import { createCorridor } from "./light-corridor-corridor.engine";
import { createFall } from "./light-corridor-fall.engine";
import { createRoad } from "./light-corridor-road.engine";
import { createSpiral } from "./light-corridor-spiral.engine";
import { controlsByStyle } from "./looks";
import { lightCorridorHomes, lightCorridorPresets } from "./presets";
import { type LightCorridorLook, lightCorridorDefaults } from "./styles";

type Style = LightCorridorLook["style"];
const engines: Record<Style, CreatePainter<LightCorridorLook>> = {
  corridor: createCorridor,
  spiral: createSpiral,
  fall: createFall,
  road: createRoad,
};
const styles = Object.keys(engines) as Style[];
const at = (
  style: Style,
  look: Partial<LightCorridorLook> = {},
  around: Parameters<typeof shaderAt<LightCorridorLook>>[3] = {},
) =>
  shaderAt<LightCorridorLook>(
    engines[style],
    controls,
    { ...lightCorridorPresets[lightCorridorHomes[style]], style, ...look },
    around,
  );
const pointer = { x: 500, y: 200, vx: 0, vy: 0, inside: true };

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

describe("US-MOT-54 LightCorridor", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <LightCorridor data-testid="box">
        <h2>Walk in at nine</h2>
      </LightCorridor>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(screen.getByRole("heading", { name: "Walk in at nine" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen, in a hidden tab and when paused, and is still with reduced motion", () => {
    const { rerender, unmount } = render(<LightCorridor data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    rerender(<LightCorridor paused data-testid="box" />);
    expect(box()).toHaveAttribute("data-paused");
    rerender(<LightCorridor data-testid="box" />);
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<LightCorridor data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers at least 3 presets for each style, the first of all its defaults", () => {
    const named = Object.values(lightCorridorPresets).map(
      (preset: Partial<LightCorridorLook>) => preset.style ?? "corridor",
    );
    for (const style of styles)
      expect(named.filter((one) => one === style).length, style).toBeGreaterThanOrEqual(3);
    expect(Object.values(lightCorridorPresets)[0]).toEqual({});
    expect(controls.parse({})).toMatchObject(lightCorridorDefaults);
  });

  it("shows the corridor, or the style its prop or its preset names", () => {
    const { rerender } = render(<LightCorridor data-testid="box" />);
    const shown = () => screen.getByTestId("box").dataset.corridor;
    expect(shown()).toBe("corridor");
    rerender(<LightCorridor preset="meteor-night" data-testid="box" />);
    expect(shown()).toBe("fall");
    rerender(<LightCorridor preset="meteor-night" style="road" data-testid="box" />);
    expect(shown()).toBe("road");
  });

  it("gives the playground only the controls each style uses", () => {
    const own: Record<Style, string[]> = {
      corridor: "waviness centerX pulseCount travel wallColor".split(" "),
      spiral: "layers twist turn depthBlur streaks spin colorSpeed".split(" "),
      fall: "count density streakWidth skyColor lens holdToRush".split(" "),
      road: "curve lanes trailCount oncomingColor poles reflections steer rush".split(" "),
    };
    for (const style of styles)
      for (const other of styles)
        for (const prop of own[other])
          expect(controlsByStyle[style]?.includes(prop), `${style}: ${prop}`).toBe(style === other);
    for (const style of styles)
      for (const prop of ["color", "color2", "glow", "grain", "pointerPull", "clickEffect"])
        expect(controlsByStyle[style], style).toContain(prop);
  });

  it("runs its light through the colours that aren't transparent", () => {
    const three = at("corridor").play(0).uCount?.[0] ?? 0;
    const one = { color2: "transparent", color3: "transparent" } as const;
    expect(at("corridor", one).play(0).uCount?.[0]).toBeLessThan(three);
  });

  it("corridor: the middle leans to the pointer, and comes back", () => {
    const { play, scene } = at("corridor", { sway: 0, entrance: false });
    const [x = 0] = play(0.1).uEnd ?? [];
    expect(x).toBeCloseTo(1);
    scene.pointer = { ...pointer, x: 780 };
    expect(play(2).uEnd?.[0]).toBeGreaterThan(x + 0.2);
    scene.pointer = { ...pointer, inside: false };
    expect(play(4).uEnd?.[0]).toBeCloseTo(x, 1);
  });

  it("corridor: pulses run inward, or outward when told", () => {
    expect(at("corridor").play(0).uPulse?.[3]).toBe(1);
    expect(at("corridor", { travel: "outward" }).play(0).uPulse?.[3]).toBe(-1);
  });

  it("spiral: draws as many arms as it has lines and layers, and winds the way it is told", () => {
    const corners = (look: Partial<LightCorridorLook>) => {
      const { play, log } = at("spiral", look);
      play(0);
      return log.corners;
    };
    expect(corners({ lines: 4, layers: 3 })).toBe(12 * corners({ lines: 1, layers: 1 }));
    const { play } = at("spiral");
    expect(play(0).uTurn?.[0]).toBe(1);
    expect(at("spiral", { turn: "left" }).play(0).uTurn?.[0]).toBe(-1);
  });

  it("spiral: a click speeds it up for a moment", () => {
    const { play, painter, scene } = at("spiral", { entrance: false });
    const turn = (seconds: number) => {
      const from = play(0).uTurn?.[2] ?? 0;
      return (play(seconds).uTurn?.[2] ?? 0) - from;
    };
    const calm = turn(1);
    painter.press?.(400, 200, scene);
    expect(turn(1)).toBeGreaterThan(calm * 1.2);
    play(4);
    expect(turn(1)).toBeCloseTo(calm);
  });

  it("fall: a held press stretches the rain, and letting go brings it back", () => {
    const { play, painter, scene } = at("fall");
    const held = () => play(1.5).uRush?.[0] ?? 0;
    expect(held()).toBe(0);
    expect(painter.press?.(400, 200, scene)).toBe(true);
    expect(held()).toBeGreaterThan(0.9);
    painter.letGo?.(scene);
    play(4);
    expect(held()).toBeLessThan(0.01);
    const off = at("fall", { holdToRush: false });
    expect(off.painter.press?.(400, 200, off.scene)).toBe(false);
  });

  it("road: a held press rushes, and the pointer steers the view", () => {
    const { play, painter, scene } = at("road", { entrance: false });
    const [, , view = 0] = play(0.1).uLook ?? [];
    painter.press?.(400, 200, scene);
    expect(play(2).uLook?.[2]).toBeGreaterThan(view * 1.2);
    painter.letGo?.(scene);
    scene.pointer = { ...pointer, x: 700 };
    expect(play(2).uLook?.[0]).toBeGreaterThan(0.1);
    scene.pointer = { ...pointer, x: 100 };
    expect(play(2).uLook?.[0]).toBeLessThan(-0.1);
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
    for (const style of styles) {
      const { unmount } = render(<LightCorridor style={style} color="chart-3" data-testid="box" />);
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
      here.painter.letGo?.(here.scene);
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
