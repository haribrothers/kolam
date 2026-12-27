import { act, render, screen, waitFor } from "@testing-library/react";
import { createRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { shaderAt } from "../../test/gl";

import { MonsoonBolt, type MonsoonBoltHandle } from ".";
import { controls } from "./controls";
import { createBolt } from "./monsoon-bolt.engine";
import { monsoonBoltPresets } from "./presets";
import { type MonsoonBoltLook, monsoonBoltDefaults } from "./styles";

const at = (
  look: Partial<MonsoonBoltLook> = {},
  around: Parameters<typeof shaderAt<MonsoonBoltLook>>[3] = {},
) => shaderAt<MonsoonBoltLook>(createBolt, controls, look, around);
const pointer = { x: 500, y: 200, vx: 0, vy: 0, inside: true };

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

describe("US-MOT-70 MonsoonBolt", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <MonsoonBolt data-testid="box">
        <h2>The rains are here</h2>
      </MonsoonBolt>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(screen.getByRole("heading", { name: "The rains are here" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen, in a hidden tab and when paused, and is still with reduced motion", () => {
    const { rerender, unmount } = render(<MonsoonBolt data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    rerender(<MonsoonBolt paused data-testid="box" />);
    expect(box()).toHaveAttribute("data-paused");
    rerender(<MonsoonBolt data-testid="box" />);
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<MonsoonBolt data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("gives its box and a way to strike through its ref, which is safe before it draws", () => {
    const ref = createRef<MonsoonBoltHandle>();
    render(<MonsoonBolt ref={ref} data-testid="box" />);
    expect(ref.current).toBe(screen.getByTestId("box"));
    expect(() => {
      ref.current?.strike();
      ref.current?.strike({ x: 40, y: 60 });
    }).not.toThrow();
  });

  it("strikes where it is told, or somewhere in the box, even with clicks turned off", () => {
    const { painter, scene, play } = at({ clickEffect: false });
    painter.press?.(400, 100, scene);
    expect(play(0.2).uWaves?.every((value) => value === 0)).toBe(true);
    painter.act?.("strike", scene, { x: 600, y: 300 });
    expect(play(0.4).uWaves?.slice(0, 2)).toEqual([1.5, 0.75]);
    // Half a second has to pass between two strikes.
    painter.act?.("strike", scene);
    expect(play(0.2).uWaves?.slice(3, 6)).toEqual([0, 0, 0]);
    painter.act?.("strike", scene);
    const [x = 0, y = 0] = play(0.2).uWaves?.slice(3, 5) ?? [];
    expect(x).toBeGreaterThan(0.3);
    expect(x).toBeLessThan(1.7);
    expect(y).toBeGreaterThan(0.3);
    expect(y).toBeLessThan(0.95);
    expect(play(4).uWaves?.every((value) => value === 0)).toBe(true);
  });

  it("never flashes: its light wavers by itself less than three times a second, in small steps", () => {
    const { play } = at({ waver: 1, speed: 3, entrance: false });
    const light = Array.from({ length: 300 }, () => play(0.02).uLight?.[0] ?? 0);
    const steps = light.slice(1).map((value, i) => value - (light[i] ?? 0));
    expect(Math.max(...steps.map(Math.abs))).toBeLessThan(0.08);
    const turns = steps.filter(
      (step, i) => i > 0 && Math.sign(step) !== Math.sign(steps[i - 1] ?? 0),
    );
    // A rise and a fall are two turns.
    expect(turns.length / 2 / 6).toBeLessThan(3);
    expect(Math.min(...light)).toBeGreaterThan(0.3);
  });

  it("grows down from the top, or is there from the start", () => {
    const { play } = at();
    expect(play(0.2).uPlace?.[3]).toBeLessThan(0.5);
    expect(play(2).uPlace?.[3]).toBe(1);
    expect(at({ entrance: false }).play(0).uPlace?.[3]).toBe(1);
  });

  it("bends to the pointer where it is, and eases back", () => {
    const { play, scene } = at({}, { pointer });
    const touched = play(1).uPointer ?? [];
    expect(touched[0]).toBeCloseTo(1.25, 1);
    expect(touched[2]).toBeGreaterThan(0.9);
    scene.pointer = { ...pointer, inside: false };
    expect(play(4).uPointer?.[2]).toBeLessThan(0.01);
  });

  it("holds one still frame with reduced motion", () => {
    const { play, painter, scene } = at({}, { still: true, pointer });
    const first = structuredClone(play(0.02));
    painter.act?.("strike", scene, { x: 600, y: 300 });
    expect(play(3)).toEqual(first);
    expect(first.uPointer?.[2]).toBe(0);
    expect(first.uPlace?.[3]).toBe(1);
  });

  it("offers at least 4 presets, the first its defaults", () => {
    expect(Object.keys(monsoonBoltPresets).length).toBeGreaterThanOrEqual(4);
    expect(Object.values(monsoonBoltPresets)[0]).toEqual({});
    expect(controls.parse({})).toMatchObject(monsoonBoltDefaults);
  });

  it("draws in a new colour when the theme changes", () => {
    const { scene, play } = at();
    scene.palette.colors[0] = [255, 0, 0];
    expect(play(0).uColors?.slice(0, 3)).toEqual([1, 0, 0]);
  });

  it("shows a still bolt in its colour without WebGL2, and logs nothing", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const error = vi.spyOn(console, "error");
    render(<MonsoonBolt color="chart-5" data-testid="box" />);
    const box = screen.getByTestId("box");
    act(() => observeScreen.show(box));
    await waitFor(() => expect(box.querySelector("[data-fallback]")).not.toBeNull());
    expect(box.querySelector("canvas")).toBeNull();
    expect(box.querySelector("[data-fallback]")?.getAttribute("style")).toContain("--chart-5");
    expect(error).not.toHaveBeenCalled();
  });
});
