import { act, render, screen, waitFor } from "@testing-library/react";
import { createRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { shaderAt } from "../../test/gl";
import { LightPour } from ".";
import { controls } from "./controls";
import { createPour } from "./light-pour.engine";
import { lightPourPresets } from "./presets";
import { type LightPourLook, lightPourDefaults } from "./styles";

const at = (
  look: Partial<LightPourLook> = {},
  around: Parameters<typeof shaderAt<LightPourLook>>[3] = {},
) => shaderAt<LightPourLook>(createPour, controls, look, around);
const pointer = { x: 500, y: 200, vx: 0, vy: 0, inside: true };

/** A box of 800 by 400 px with a card in it, and the painter's canvas in its layer. */
const boxWithCard = (card: { left: number; top: number; width: number; height: number }) => {
  const host = document.createElement("div");
  const layer = document.createElement("div");
  const canvas = document.createElement("canvas");
  const target = document.createElement("div");
  target.setAttribute("data-light-target", "");
  layer.append(canvas);
  host.append(layer, target);
  document.body.append(host);
  const rect = (left: number, top: number, width: number, height: number) =>
    ({
      left,
      top,
      width,
      height,
      right: left + width,
      bottom: top + height,
      x: left,
      y: top,
    }) as DOMRect;
  vi.spyOn(host, "getBoundingClientRect").mockReturnValue(rect(0, 0, 800, 400));
  const place = vi.spyOn(target, "getBoundingClientRect");
  const move = (to: typeof card) =>
    place.mockReturnValue(rect(to.left, to.top, to.width, to.height));
  move(card);
  return { canvas, move, host };
};

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
  document.body.innerHTML = "";
});

describe("US-MOT-70 LightPour", () => {
  it("is a decorative layer behind its card that never catches the pointer", async () => {
    const { container } = render(
      <LightPour data-testid="box">
        <div data-light-target="">
          <h2>Studio for teams</h2>
        </div>
      </LightPour>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(screen.getByRole("heading", { name: "Studio for teams" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("marks a card given by ref as the one the light falls on", () => {
    const card = createRef<HTMLDivElement>();
    const { rerender } = render(
      <LightPour target={card}>
        <div ref={card} data-testid="card" />
      </LightPour>,
    );
    expect(screen.getByTestId("card")).toHaveAttribute("data-light-target");
    rerender(
      <LightPour>
        <div ref={card} data-testid="card" />
      </LightPour>,
    );
    expect(screen.getByTestId("card")).not.toHaveAttribute("data-light-target");
  });

  it("stops off screen, in a hidden tab and when paused, and is still with reduced motion", () => {
    const { rerender, unmount } = render(<LightPour data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    rerender(<LightPour paused data-testid="box" />);
    expect(box()).toHaveAttribute("data-paused");
    rerender(<LightPour data-testid="box" />);
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<LightPour data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("lands on the card's top and follows it every frame when it moves or changes size", () => {
    const { scene, log } = at({ entrance: false });
    const { canvas, move } = boxWithCard({ left: 200, top: 200, width: 400, height: 160 });
    const painter = createPour(canvas);
    if (!painter) throw new Error("no painter");
    const draw = () => {
      painter.advance(0.02, scene);
      painter.draw(scene);
      return log.uniforms;
    };
    let seen = draw();
    expect(seen.uCard).toEqual([0.5, 0.5, 1.5, 0.9]);
    // The beam falls at three fifths of the width, onto the card.
    expect(seen.uBeam?.[0]).toBeCloseTo(1.2, 5);
    move({ left: 40, top: 100, width: 200, height: 100 });
    seen = draw();
    expect(seen.uCard).toEqual([0.1, 0.25, 0.6, 0.5]);
    // Kept on the card when the card moves away from where the beam would fall.
    expect(seen.uBeam?.[0]).toBeCloseTo(0.56, 5);
    expect(seen.uShape?.[1]).toBe(1);
  });

  it("lands down the middle at `landing` with no card in view", () => {
    const { play } = at({ landing: 0.5, entrance: false });
    const seen = play(0.1);
    expect(seen.uShape?.[1]).toBe(0);
    expect(seen.uCard?.[1]).toBeCloseTo(0.08 + 0.92 * 0.5, 5);
    expect(seen.uBeam?.[0]).toBeCloseTo(1.2, 5);
    expect(at({ landing: 1, entrance: false }).play(0).uCard?.[1]).toBeCloseTo(1, 5);
  });

  it("keeps the card in the moment it saves, so a picture made without the page draws it", () => {
    const { scene, play, painter: picture } = at({ entrance: false });
    const { canvas } = boxWithCard({ left: 200, top: 200, width: 400, height: 160 });
    const painter = createPour(canvas);
    painter?.draw(scene);
    picture.restore(painter?.save(), scene);
    const seen = play(0);
    expect(seen.uCard).toEqual([0.5, 0.5, 1.5, 0.9]);
    // Off the page it draws the card itself.
    expect(seen.uShape?.[1]).toBe(2);
  });

  it("drops the beam, then lets the light run out along the edge, or is there from the start", () => {
    const { play } = at();
    const early = play(0.2).uAir?.[1] ?? 0;
    expect(early).toBeLessThan(0.5);
    expect(play(1).uAir?.[1]).toBeGreaterThan(1);
    expect(at({ entrance: false }).play(0).uAir?.[1]).toBe(99);
  });

  it("brightens round the pointer and eases back, and a click sends a wave", () => {
    const { play, scene, painter } = at({}, { pointer });
    const touched = play(1).uPointer ?? [];
    expect(touched[0]).toBeCloseTo(1.25, 1);
    expect(touched[2]).toBeGreaterThan(0.9);
    scene.pointer = { ...pointer, inside: false };
    expect(play(4).uPointer?.[2]).toBeLessThan(0.01);
    painter.press?.(400, 100, scene);
    expect(play(0.2).uWaves?.slice(0, 2)).toEqual([1, 0.25]);
    expect(
      at({ clickEffect: false })
        .play(0)
        .uWaves?.every((value) => value === 0),
    ).toBe(true);
  });

  it("breathes slowly, so its light never jumps", () => {
    const { play } = at({ breathe: 1, entrance: false });
    const light = Array.from({ length: 300 }, () => play(0.02).uAir?.[2] ?? 0);
    const steps = light.slice(1).map((value, i) => value - (light[i] ?? 0));
    expect(Math.max(...steps.map(Math.abs))).toBeLessThan(0.01);
    expect(Math.min(...light)).toBeGreaterThan(0.7);
  });

  it("holds one still frame with reduced motion", () => {
    const { play, painter, scene } = at({}, { still: true, pointer });
    const first = structuredClone(play(0.02));
    painter.press?.(400, 100, scene);
    expect(play(3)).toEqual(first);
    expect(first.uPointer?.[2]).toBe(0);
    expect(first.uAir?.[1]).toBe(99);
  });

  it("offers at least 4 presets, the first its defaults", () => {
    expect(Object.keys(lightPourPresets).length).toBeGreaterThanOrEqual(4);
    expect(Object.values(lightPourPresets)[0]).toEqual({});
    expect(controls.parse({})).toMatchObject(lightPourDefaults);
  });

  it("draws in a new colour when the theme changes", () => {
    const { scene, play } = at();
    scene.palette.colors[0] = [255, 0, 0];
    expect(play(0).uColors?.slice(0, 3)).toEqual([1, 0, 0]);
  });

  it("shows a still beam in its colour without WebGL2, and logs nothing", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const error = vi.spyOn(console, "error");
    render(<LightPour color="chart-5" data-testid="box" />);
    const box = screen.getByTestId("box");
    act(() => observeScreen.show(box));
    await waitFor(() => expect(box.querySelector("[data-fallback]")).not.toBeNull());
    expect(box.querySelector("canvas")).toBeNull();
    expect(box.querySelector("[data-fallback]")?.getAttribute("style")).toContain("--chart-5");
    expect(error).not.toHaveBeenCalled();
  });
});
