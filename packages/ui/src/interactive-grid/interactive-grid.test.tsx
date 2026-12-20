import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import type { CreatePainter } from "../../lib/background/background";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { shaderAt } from "../../test/gl";

import { InteractiveGrid } from ".";
import { controls } from "./controls";
import { createLight } from "./interactive-grid-light.engine";
import { createRipple } from "./interactive-grid-ripple.engine";
import { createSpring } from "./interactive-grid-spring.engine";
import { createTurn } from "./interactive-grid-turn.engine";
import { controlsByCell, controlsByEffect } from "./looks";
import { interactiveGridHomes, interactiveGridPresets } from "./presets";
import {
  type InteractiveGridLook,
  interactiveGridColors,
  interactiveGridDefaults,
  interactiveGridStill,
} from "./styles";

type Style = InteractiveGridLook["effect"];
const engines: Record<Style, CreatePainter<InteractiveGridLook>> = {
  light: createLight,
  ripple: createRipple,
  turn: createTurn,
  spring: createSpring,
};
const styles = Object.keys(engines) as Style[];
/** The look a style opens with: its own preset over the defaults. */
const home = (style: Style): InteractiveGridLook => ({
  ...interactiveGridDefaults,
  ...(interactiveGridPresets[interactiveGridHomes[style]] as Partial<InteractiveGridLook>),
  effect: style,
});
const at = (
  style: Style,
  look: Partial<InteractiveGridLook> = {},
  around: Parameters<typeof shaderAt<InteractiveGridLook>>[3] = {},
) => shaderAt<InteractiveGridLook>(engines[style], controls, { ...home(style), ...look }, around);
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

describe("US-MOT-28 InteractiveGrid", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <InteractiveGrid data-testid="box">
        <h2>Every cell is an API</h2>
      </InteractiveGrid>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(screen.getByRole("heading", { name: "Every cell is an API" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen, in a hidden tab and when paused, and is still with reduced motion", () => {
    const { rerender, unmount } = render(<InteractiveGrid data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    rerender(<InteractiveGrid paused data-testid="box" />);
    expect(box()).toHaveAttribute("data-paused");
    rerender(<InteractiveGrid data-testid="box" />);
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<InteractiveGrid data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers at least 2 presets for each effect, the first of all its defaults", () => {
    const named = Object.values(interactiveGridPresets).map(
      (preset: Partial<InteractiveGridLook>) => preset.effect ?? "light",
    );
    for (const style of styles) {
      expect(named.filter((one) => one === style).length, style).toBeGreaterThanOrEqual(2);
      const first: Partial<InteractiveGridLook> =
        interactiveGridPresets[interactiveGridHomes[style]];
      expect(first.effect ?? "light").toBe(style);
    }
    expect(Object.values(interactiveGridPresets)[0]).toEqual({});
    expect(controls.parse({})).toMatchObject(interactiveGridDefaults);
  });

  it("shows its first effect, or the one its prop or its preset names", () => {
    const { rerender } = render(<InteractiveGrid data-testid="box" />);
    const shown = () => screen.getByTestId("box").getAttribute("data-effect");
    expect(shown()).toBe("light");
    for (const style of styles) {
      rerender(<InteractiveGrid effect={style} data-testid="box" />);
      expect(shown()).toBe(style);
      rerender(<InteractiveGrid preset={interactiveGridHomes[style]} data-testid="box" />);
      expect(shown()).toBe(style);
    }
    rerender(<InteractiveGrid preset="cube-court" effect="light" data-testid="box" />);
    expect(shown()).toBe("light");
  });

  it("gives the playground only the controls each effect uses", () => {
    const own: Record<Style, string[]> = {
      light: ["reach", "falloff", "hold", "fadeTime", "fillOpacity", "trail", "twinkle", "rainbow"],
      ripple: ["rippleStrength", "rippleSpeed", "rippleSize", "autoRipple", "rippleEvery"],
      turn: [
        ...["maxAngle", "mode", "mark", "stretch", "inertia", "bounce", "scatter", "delay"],
        ...["markLength", "brush", "rainbow"],
      ],
      spring: ["strength", "bounce", "tension", "returnTime", "swell", "stretch"],
    };
    const some = new Set(Object.values(own).flat());
    for (const effect of styles) {
      const shown = controlsByEffect[effect] ?? [];
      expect(shown.filter((name) => some.has(name)).sort(), effect).toEqual(
        [...own[effect]].sort(),
      );
      for (const shared of ["cell", "cellSize", "tiltX", "drift", "restOpacity", "clickReach"])
        expect(shown, effect).toContain(shared);
    }
    // Some mean something for one kind of cell only.
    expect(controlsByCell.faceColor).toEqual(["cube"]);
    expect(controlsByCell.mark).toEqual(["line"]);
    expect(controlsByCell.shape).toEqual(["shape"]);
  });

  it("uses theme colours, or the project's own", () => {
    for (const style of styles) {
      const colors = interactiveGridColors(home(style));
      expect(colors, style).toHaveLength(6);
      for (const color of colors) expect(color).toMatch(/^var\(--/);
      expect(interactiveGridColors({ ...home(style), color: "#0f6" })).toContain("#0f6");
    }
  });

  it("shows a still version without WebGL2, different for each effect, and logs nothing", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const error = vi.spyOn(console, "error");
    const warn = vi.spyOn(console, "warn");
    for (const style of styles) {
      const { unmount } = render(<InteractiveGrid effect={style} data-testid="box" />);
      const box = screen.getByTestId("box");
      act(() => observeScreen.show(box));
      await waitFor(() => expect(box.querySelector("[data-fallback]")).not.toBeNull());
      expect(box.querySelector("canvas")).toBeNull();
      unmount();
    }
    const still = styles.map((style) => interactiveGridStill(home(style)).backgroundImage);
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

  /** The cells an effect that places them one by one has drawn: place, turn, light and size. */
  const placed = ({ log }: ReturnType<typeof at>) =>
    Array.from({ length: log.corners / 6 }, (_, i) => {
      const [x = 0, y = 0, turn = 0, light = 0, wide = 0, high = 0] = log.numbers.subarray(
        i * 8,
        i * 8 + 8,
      );
      return { x, y, turn, light, wide, high };
    });
  /** The middle of the box in cells is nothing across and nothing down. */
  const far = ({ x, y }: { x: number; y: number }) => Math.hypot(x, y);

  it("turn: stands every stroke in closed rings round the pointer, and round the middle without one", () => {
    const here = at("turn", { wander: false });
    const square = (from: { x: number; y: number }) => {
      for (const { x, y, turn } of placed(here)) {
        const [dx, dy] = [x - from.x, y - from.y];
        if (Math.hypot(dx, dy) < 1) continue;
        // Square to the line to the middle.
        const along = (dx * Math.cos(turn) + dy * Math.sin(turn)) / Math.hypot(dx, dy);
        expect(Math.abs(along)).toBeLessThan(0.05);
      }
    };
    run(here, 0.02);
    expect(placed(here).length).toBeGreaterThan(300);
    square({ x: 0, y: 0 });
    here.scene.pointer = { ...pointer };
    run(here, 8);
    square({ x: -200 / 24, y: -100 / 24 });
    const near = placed(here).filter((one) => Math.hypot(one.x + 200 / 24, one.y + 100 / 24) < 3);
    const off = placed(here).filter((one) => one.x > 8);
    expect(Math.min(...near.map(({ light }) => light))).toBeGreaterThan(0.5);
    expect(Math.max(...off.map(({ light }) => light))).toBeLessThan(0.2);
    expect(near[0]?.wide).toBeGreaterThan(off[0]?.wide ?? 9);
  });

  it("turn: turns cubes up to 45° toward the pointer, and leaves the far ones flat", () => {
    const here = at(
      "turn",
      { cell: "cube", cellSize: 40 },
      { pointer: { ...pointer, x: 400, y: 200 } },
    );
    run(here, 6);
    const cubes = placed(here).map((one) => ({ ...one, lean: Math.hypot(one.wide, one.high) }));
    const most = Math.max(...cubes.map(({ lean }) => lean));
    expect(most).toBeGreaterThan(0.5);
    expect(most).toBeLessThanOrEqual(Math.PI / 4 + 0.02);
    for (const one of cubes) if (far(one) > 9) expect(one.lean).toBeLessThan(0.03);
  });

  it("spring: the pointer pushes the dots along, they swell and crowd, and come back", () => {
    const here = at("spring", { wander: false });
    run(here, 2);
    const rest = placed(here);
    here.scene.pointer = { ...pointer, y: 200 };
    for (let x = 200; x <= 500; x += 20) {
      here.scene.pointer.x = x;
      here.play(0.02);
    }
    const now = placed(here);
    const moved = now.map((one, i) => one.x - (rest[i]?.x ?? 0));
    expect(Math.max(...moved)).toBeGreaterThan(0.5);
    const swollen = now.filter(({ light }) => light > 0.8);
    expect(swollen.length).toBeGreaterThan(5);
    for (const { wide } of swollen) expect(wide).toBeGreaterThan(1.7);
    // Far from its way nothing has moved.
    for (const [i, one] of rest.entries())
      if (Math.abs(one.y) > 9) expect(Math.abs(moved[i] ?? 0)).toBeLessThan(0.1);
    here.scene.pointer.inside = false;
    run(here, 8);
    for (const [i, one] of placed(here).entries()) {
      expect(one.x).toBeCloseTo(rest[i]?.x ?? 0, 1);
      expect(one.light).toBeLessThan(0.05);
    }
  });

  it("spring: a click pushes a ring of dots outward", () => {
    const here = at("spring", { wander: false });
    run(here, 1);
    const rest = placed(here);
    here.painter.press?.(400, 200, here.scene);
    run(here, 0.3);
    const out = placed(here).map((one, i) => far(one) - far(rest[i] ?? one));
    expect(Math.max(...out)).toBeGreaterThan(0.2);
    expect(Math.max(...out)).toBeGreaterThan(-Math.min(...out));
  });

  it("ripple: a ring starts from the middle every few seconds, from anywhere, or not at all", () => {
    const starts = (autoRipple: InteractiveGridLook["autoRipple"]) => {
      const { play } = at("ripple", { autoRipple, rippleEvery: 1 });
      const seen = new Set<string>();
      for (let i = 0; i < 4; i++) {
        const [x, y, , strong] = play(1).uRings ?? [];
        if (strong) seen.add([x, y].map((one) => one?.toFixed(2)).join());
      }
      return seen;
    };
    expect([...starts("center")]).toEqual(["1.00,0.50"]);
    expect(starts("random").size).toBeGreaterThan(2);
    expect(starts("none").size).toBe(0);
  });

  it("light: wanders over the grid until the pointer comes, unless told not to", () => {
    const here = at("light");
    const hand = () => here.play(0.6).uHand?.slice(2) ?? [];
    const [first, second] = [hand(), hand()];
    expect(first).not.toEqual(second);
    expect(here.play(0.02).uLight?.[0]).toBeGreaterThan(0.5);
    expect(at("light", { wander: false }).play(1).uLight?.[0]).toBe(0);
  });

  it("draws every cell with every effect, also tilted, turned and drifting", () => {
    for (const effect of styles)
      for (const cell of controls.shape.cell.unwrap().options) {
        const here = at(effect, { cell, tiltX: 30, tiltY: -20, angle: 15, drift: "diagonal" });
        const { uKind } = here.play(1.5);
        expect(uKind?.[0]).toBe(["square", "dot", "line", "shape", "cube"].indexOf(cell));
        expect(here.log.numbers.every(Number.isFinite), `${effect} ${cell}`).toBe(true);
      }
  });
});
