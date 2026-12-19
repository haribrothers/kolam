import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { painterAt } from "../../test/painter";

import { InteractiveGrid } from ".";
import { controls } from "./controls";
import { createInteractiveGrid } from "./interactive-grid.engine";
import { interactiveGridPresets } from "./presets";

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

  it("stops off screen and in a hidden tab, and marks itself still with reduced motion", () => {
    const { unmount } = render(<InteractiveGrid data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<InteractiveGrid data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers 4 presets, the first of them its defaults", () => {
    expect(Object.keys(interactiveGridPresets)).toEqual([
      "courtyard-stones",
      "pulli-ripple",
      "jasmine-turn",
      "reed-field",
    ]);
    expect(Object.values(interactiveGridPresets)[0]).toEqual({});
  });

  const at = (x: number, y: number) => ({ pointer: { x, y, vx: 0, vy: 0, inside: true } });
  const away = { pointer: { x: 0, y: 0, vx: 0, vy: 0, inside: false } };
  /** The middles of the cells that are lit: each is drawn round its own place. */
  const lit = (calls: { name: string; args: number[] }[]) =>
    calls
      .filter(({ name }) => name === "translate")
      .map(({ args }) => [args[0] ?? 0, args[1] ?? 0]);

  it("lights the cells under and near the pointer in the subtle accent", () => {
    const { play, draw, painter, scene } = painterAt(
      createInteractiveGrid,
      controls,
      {},
      at(400, 200),
    );
    expect(painter.colors(scene.settings)[0]).toBe("var(--accent-subtle)");
    play(0.1);
    const cells = lit(draw());
    expect(cells.length).toBeGreaterThan(4);
    for (const [x = 0, y = 0] of cells) expect(Math.hypot(x - 400, y - 200)).toBeLessThan(160);
  });

  it("fades them back over the slower duration once the pointer has gone", () => {
    const { play, draw, scene } = painterAt(
      createInteractiveGrid,
      controls,
      { wander: false },
      at(400, 200),
    );
    play(0.1);
    Object.assign(scene, away);
    play(0.2);
    expect(lit(draw()).length).toBeGreaterThan(0);
    play(0.4);
    expect(lit(draw())).toEqual([]);
  });

  it("draws squares, dots, lines and shapes", () => {
    const drawn = (["square", "dot", "line", "shape"] as const).map((cell) => {
      const { play, draw } = painterAt(createInteractiveGrid, controls, { cell }, at(400, 200));
      play(0.1);
      return draw()
        .map(({ name }) => name)
        .join(" ");
    });
    expect(new Set(drawn).size).toBe(4);
  });

  it("sends a ring outward with effect ripple", () => {
    const { painter, scene, play, draw } = painterAt(createInteractiveGrid, controls, {
      effect: "ripple",
      reach: 300,
      wander: false,
    });
    painter.press?.(400, 200, scene);
    const ring = () => {
      const far = lit(draw()).map(([x = 0, y = 0]) => Math.hypot(x - 400, y - 200));
      return Math.max(...far);
    };
    play(0.2);
    const near = ring();
    play(0.3);
    expect(ring()).toBeGreaterThan(near);
  });

  it("turns the cells near the pointer with effect turn", () => {
    const { play, draw } = painterAt(
      createInteractiveGrid,
      controls,
      { effect: "turn" },
      at(400, 200),
    );
    play(0.1);
    expect(Math.max(...draw("rotate").map(({ args }) => args[0] ?? 0))).toBeGreaterThan(0.5);
  });

  it("lights the cell a finger taps", () => {
    const { painter, scene, play, draw } = painterAt(
      createInteractiveGrid,
      controls,
      { wander: false },
      { coarse: true },
    );
    expect(lit(draw())).toEqual([]);
    painter.press?.(110, 110, scene);
    play(0.04);
    expect(lit(draw()).some(([x = 0, y = 0]) => Math.hypot(x - 110, y - 110) < 44)).toBe(true);
  });

  it("holds still and ignores the pointer with reduced motion", () => {
    const { painter, scene, play, draw } = painterAt(
      createInteractiveGrid,
      controls,
      {},
      { ...at(400, 200), still: true },
    );
    const first = draw().map(({ args }) => args);
    painter.press?.(400, 200, scene);
    play(1);
    expect(draw().map(({ args }) => args)).toEqual(first);
  });
});
