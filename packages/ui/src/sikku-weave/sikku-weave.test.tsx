import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { painterAt } from "../../test/painter";
import { SikkuWeave } from ".";
import { controls } from "./controls";
import { sikkuWeavePresets } from "./presets";
import { createSikkuWeave } from "./sikku-weave.engine";

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

describe("US-MOT-56 SikkuWeave", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <SikkuWeave data-testid="box">
        <h2>Drawn by hand, one line at a time</h2>
      </SikkuWeave>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(
      screen.getByRole("heading", { name: "Drawn by hand, one line at a time" }),
    ).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen and in a hidden tab, and marks itself still with reduced motion", () => {
    const { unmount } = render(<SikkuWeave data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<SikkuWeave data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers 6 presets, the first of them its defaults", () => {
    expect(Object.keys(sikkuWeavePresets)).toEqual([
      "doorstep",
      "rice-flour",
      "lamp-trail",
      "festival",
      "quiet-grid",
      "temple-floor",
    ]);
    expect(Object.values(sikkuWeavePresets)[0]).toEqual({});
  });

  const at = (look = {}, around = {}) => painterAt(createSikkuWeave, controls, look, around);
  const strokes = (made: ReturnType<typeof at>) => made.draw("stroke").length;

  it("draws the line in over the first seconds, then holds it for 8", () => {
    const made = at({ dots: false, pointerGlow: false });
    expect(strokes(made)).toBe(0);
    made.play(3);
    expect(strokes(made)).toBeGreaterThan(0);
    expect(made.painter.save()).toMatchObject({ phase: "drawing", generation: 0 });
    made.play(7.2);
    expect(made.painter.save()).toMatchObject({ phase: "holding", generation: 0 });
    made.play(7.5);
    expect(made.painter.save()).toMatchObject({ phase: "holding", generation: 0 });
    made.play(3.5);
    expect(made.painter.save()).toMatchObject({ phase: "drawing", generation: 1 });
  });

  it("starts finished with drawIn off, and is finished with reduced motion", () => {
    const made = at({ drawIn: false });
    expect(strokes(made)).toBeGreaterThan(0);
    expect(strokes(at({}, { still: true }))).toBeGreaterThan(0);
  });

  it("sends a bright head round the line in trace mode", () => {
    const plain = at({ drawIn: false, mode: "draw", pointerGlow: false });
    const traced = at({ drawIn: false, mode: "trace", pointerGlow: false });
    expect(strokes(traced)).toBeGreaterThan(strokes(plain) + 10);
  });

  it("reweaves a few crossings after each hold in weave mode", () => {
    const made = at({ drawIn: false, mode: "weave", hold: 2 });
    made.play(2.2);
    expect(made.painter.save()).toMatchObject({ weaves: 1, generation: 0 });
    expect(strokes(made)).toBeGreaterThan(0);
  });

  it("glows round the pointer, and a click draws the next design from there, once a second at most", () => {
    const pointer = { x: 400, y: 200, vx: 0, vy: 0, inside: true };
    const made = at({ drawIn: false }, { pointer });
    const before = made.draw("fill").length;
    made.play(1);
    expect(made.draw("fill").length).toBeGreaterThan(before);
    made.play(1);
    made.painter.press?.(400, 200, made.scene);
    expect(made.painter.save()).toMatchObject({ phase: "drawing", generation: 1 });
    made.painter.press?.(100, 100, made.scene);
    expect(made.painter.save()).toMatchObject({ generation: 1 });
  });

  it("carries on from a saved moment on another canvas", () => {
    const made = at({ mode: "weave", hold: 1, drawIn: false });
    made.play(6);
    const other = at({ mode: "weave", hold: 1, drawIn: false });
    other.painter.restore(made.painter.save(), other.scene);
    const args = (painter: ReturnType<typeof at>) =>
      painter.draw().map(({ name, width, alpha }) => [name, width, alpha]);
    expect(args(other)).toEqual(args(made));
  });
});
