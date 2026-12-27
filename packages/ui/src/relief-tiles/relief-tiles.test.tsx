import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { shaderAt } from "../../test/gl";
import { ReliefTiles } from ".";
import { controls } from "./controls";
import { reliefTilesPresets } from "./presets";
import { createReliefTiles } from "./relief-tiles.engine";
import { type ReliefTilesLook, reliefTilesDefaults } from "./styles";

const at = (
  look: Partial<ReliefTilesLook> = {},
  around: Parameters<typeof shaderAt<ReliefTilesLook>>[3] = {},
) => shaderAt<ReliefTilesLook>(createReliefTiles, controls, look, around);
const pointer = { x: 500, y: 300, vx: 0, vy: 0, inside: true };

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

describe("US-MOT-71 ReliefTiles", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <ReliefTiles data-testid="box">
        <h2>Laid by hand</h2>
      </ReliefTiles>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(screen.getByRole("heading", { name: "Laid by hand" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen, in a hidden tab and when paused, and is still with reduced motion", () => {
    const { rerender, unmount } = render(<ReliefTiles data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    rerender(<ReliefTiles paused data-testid="box" />);
    expect(box()).toHaveAttribute("data-paused");
    rerender(<ReliefTiles data-testid="box" />);
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<ReliefTiles data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("lays its tiles in perspective, turned 35°, with the horizon above the box", () => {
    const seen = at().play(0.1);
    const [horizon = 0, eye = 0, slant = 0] = seen.uView ?? [];
    expect(horizon).toBeLessThan(0);
    // A tile a little above the middle is `cell` px wide: the eye's height is in tiles.
    expect(eye).toBeCloseTo(((0.4 - horizon) * 400) / 64, 5);
    expect(slant).toBeGreaterThan(1);
    expect(seen.uTurn?.[0]).toBeCloseTo(Math.cos((35 * Math.PI) / 180), 5);
    // The tiles in front are larger than those halfway up, and those far off smaller still.
    expect((1 - horizon) / (0.5 - horizon)).toBeGreaterThan(1.5);
  });

  it("draws a quarter as many tiles on a touch screen", () => {
    const fine = at().play(0).uView?.[1] ?? 0;
    const coarse = at({}, { coarse: true }).play(0).uView?.[1] ?? 0;
    expect(coarse).toBeCloseTo(fine / 2, 5);
  });

  it("places its two lights by `lighting`: one each side, behind, or above", () => {
    const split = at({ lighting: "split" }).play(0);
    const behind = at({ lighting: "behind" }).play(0);
    const above = at({ lighting: "above" }).play(0);
    const [x1 = 0, y1 = 0, z1 = 0] = split.uL1 ?? [];
    const [x2 = 0] = split.uL2 ?? [];
    expect(x1).toBeLessThan(0);
    expect(x2).toBeGreaterThan(0);
    expect(behind.uL1?.[2]).toBeGreaterThan(z1 * 2);
    expect(above.uL1?.[1]).toBeGreaterThan(y1 * 2.5);
  });

  it("sends a ring of raised tiles outward every `pulseGap` seconds, or none", () => {
    const { play } = at({ pulseGap: 2, speed: 1 });
    const first = play(0.5).uPulse ?? [];
    const later = play(1).uPulse ?? [];
    expect(later[2]).toBeGreaterThan(first[2] ?? 0);
    expect(
      at({ pulse: 0 })
        .play(1)
        .uPulse?.every((value) => value === 0),
    ).toBe(true);
  });

  it("lifts the tiles near the pointer, presses them with `press`, and eases back", () => {
    const { play, scene } = at({}, { pointer });
    expect(play(1).uHand?.[2]).toBeGreaterThan(0.8);
    scene.pointer = { ...pointer, inside: false };
    expect(play(4).uHand?.[2]).toBeLessThan(0.01);
    expect(at({ pointerEffect: "press" }, { pointer }).play(1).uHand?.[2]).toBeLessThan(-0.5);
    expect(at({ followPointer: false }, { pointer }).play(1).uHand?.[2]).toBe(0);
  });

  it("sends a stronger ring from a click", () => {
    const { play, scene, painter } = at();
    painter.press?.(400, 300, scene);
    const ring = play(0.3).uStrike ?? [];
    expect(ring[2]).toBeGreaterThan(0.2);
    expect(
      at({ clickEffect: false })
        .play(0)
        .uStrike?.every((value) => value === 0),
    ).toBe(true);
  });

  it("lights up tile by tile from the middle, or is there from the start", () => {
    const { play } = at();
    expect(play(0.2).uMore?.[1]).toBeLessThan(4);
    expect(play(2).uMore?.[1]).toBeGreaterThan(15);
    expect(at({ entrance: false }).play(0).uMore?.[1]).toBe(999);
  });

  it("holds one still frame with reduced motion", () => {
    const { play, painter, scene } = at({}, { still: true, pointer });
    const first = structuredClone(play(0.02));
    painter.press?.(400, 100, scene);
    expect(play(3)).toEqual(first);
    expect(first.uHand?.[2]).toBe(0);
  });

  it("offers at least 4 presets, the first its defaults", () => {
    expect(Object.keys(reliefTilesPresets).length).toBeGreaterThanOrEqual(4);
    expect(Object.values(reliefTilesPresets)[0]).toEqual({});
    expect(controls.parse({})).toMatchObject(reliefTilesDefaults);
  });

  it("draws in new colours when the theme changes", () => {
    const { scene, play } = at();
    scene.palette.colors[1] = [255, 0, 0];
    expect(play(0).uColors?.slice(3, 6)).toEqual([1, 0, 0]);
  });

  it("shows still tiles in its colours without WebGL2, and logs nothing", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const error = vi.spyOn(console, "error");
    render(<ReliefTiles light1="chart-5" data-testid="box" />);
    const box = screen.getByTestId("box");
    act(() => observeScreen.show(box));
    await waitFor(() => expect(box.querySelector("[data-fallback]")).not.toBeNull());
    expect(box.querySelector("canvas")).toBeNull();
    expect(box.querySelector("[data-fallback]")?.getAttribute("style")).toContain("--chart-5");
    expect(error).not.toHaveBeenCalled();
  });
});
