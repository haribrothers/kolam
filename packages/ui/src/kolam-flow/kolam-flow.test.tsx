import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import type { CreatePainter } from "../../lib/background/background";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { shaderAt } from "../../test/gl";

import { KolamFlow } from ".";
import { controls } from "./controls";
import { createFibres } from "./kolam-flow-fibres.engine";
import { createFlux } from "./kolam-flow-flux.engine";
import { createLines } from "./kolam-flow-lines.engine";
import { createPinched } from "./kolam-flow-pinched.engine";
import { createTwists } from "./kolam-flow-twists.engine";
import { controlsByStyle } from "./looks";
import { kolamFlowHomes, kolamFlowPresets } from "./presets";
import { type KolamFlowLook, kolamFlowColorCount, kolamFlowDefaults } from "./styles";

type Style = KolamFlowLook["style"];
const engines: Record<Style, CreatePainter<KolamFlowLook>> = {
  lines: createLines,
  pinched: createPinched,
  fibres: createFibres,
  flux: createFlux,
  twists: createTwists,
};
const styles = Object.keys(engines) as Style[];
const at = (
  style: Style,
  look: Partial<KolamFlowLook> = {},
  around: Parameters<typeof shaderAt<KolamFlowLook>>[3] = {},
) =>
  shaderAt<KolamFlowLook>(
    engines[style],
    controls,
    { ...(kolamFlowPresets[kolamFlowHomes[style]] as Partial<KolamFlowLook>), style, ...look },
    around,
  );
const pointer = { x: 200, y: 100, vx: 0, vy: 0, inside: true };

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

describe("US-MOT-46 KolamFlow", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <KolamFlow data-testid="box">
        <h2>Two weeks of the Margazhi season</h2>
      </KolamFlow>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(screen.getByRole("heading", { name: "Two weeks of the Margazhi season" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen, in a hidden tab and when paused, and is still with reduced motion", () => {
    const { rerender, unmount } = render(<KolamFlow data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    rerender(<KolamFlow paused data-testid="box" />);
    expect(box()).toHaveAttribute("data-paused");
    rerender(<KolamFlow data-testid="box" />);
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<KolamFlow data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers at least 2 presets for each style, the first of all its defaults", () => {
    const named = Object.values(kolamFlowPresets).map(
      (preset: Partial<KolamFlowLook>) => preset.style ?? "lines",
    );
    for (const style of styles) {
      expect(named.filter((one) => one === style).length, style).toBeGreaterThanOrEqual(2);
      const home: Partial<KolamFlowLook> = kolamFlowPresets[kolamFlowHomes[style]];
      expect(home.style ?? "lines").toBe(style);
    }
    expect(Object.values(kolamFlowPresets)[0]).toEqual({});
    expect(controls.parse({})).toMatchObject(kolamFlowDefaults);
  });

  it("shows the lines, or the style its prop or its preset names", () => {
    const { rerender } = render(<KolamFlow data-testid="box" />);
    const shown = () => screen.getByTestId("box").dataset.flow;
    expect(shown()).toBe("lines");
    rerender(<KolamFlow style="flux" data-testid="box" />);
    expect(shown()).toBe("flux");
    rerender(<KolamFlow preset="temple-rope" data-testid="box" />);
    expect(shown()).toBe("twists");
    rerender(<KolamFlow preset="temple-rope" style="pinched" data-testid="box" />);
    expect(shown()).toBe("pinched");
  });

  it("gives the playground only the controls each style uses", () => {
    const own: Record<Style, string[]> = {
      lines: ["height", "gap", "folds", "split", "fray", "softness", "taper", "pointerEffect"],
      pinched: ["coreColor", "crossings", "pinch", "glowReach", "position", "pulses", "mirror"],
      fibres: ["layers", "fibresEach", "fibre", "depthBlur", "focus", "dust", "blendColors"],
      flux: ["turbulence", "fluidity", "edgeWidth", "shimmer", "flowTo", "pointerLag"],
      twists: ["count", "twist", "spread", "depth"],
    };
    for (const style of styles)
      for (const prop of own[style]) expect(controlsByStyle[style], style).toContain(prop);
    for (const prop of ["folds", "crossings", "layers", "turbulence"])
      expect(styles.filter((style) => controlsByStyle[style]?.includes(prop))).toHaveLength(1);
    for (const style of styles)
      for (const prop of ["brightness", "glow", "opacity", "grain", "seed", "clickEffect"])
        expect(controlsByStyle[style], style).toContain(prop);
  });

  it("draws about ninety threads, six that cross, 48 strokes, and ribbons of 72 rows", () => {
    const drawn = (style: Style, look: Partial<KolamFlowLook> = {}) => {
      const { play, log } = at(style, look);
      play(0.1);
      return log.instances;
    };
    expect(drawn("lines")).toBe(90);
    // The flare is the threads themselves, so more crossings draw nothing more.
    expect(drawn("pinched")).toBe(6);
    expect(drawn("pinched", { crossings: 3 })).toBe(6);
    // The magnet brings out the ones past the first 40.
    expect(drawn("flux")).toBe(48);
    expect(drawn("fibres", { dust: 0 })).toBe(3 * 72);
    expect(drawn("twists", { count: 2 })).toBe(2 * 42);
  });

  it("draws fewer strokes and less dust on a touch screen", () => {
    for (const style of ["flux", "fibres"] as const) {
      const { play, log, scene } = at(style);
      play(0.1);
      const before = log.instances;
      scene.coarse = true;
      play(0.1);
      expect(log.instances).toBeLessThan(before);
    }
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
      expect(at(style, all).play(0.02).uCount).toEqual([kolamFlowColorCount[style]]);
      const one = { color2: "transparent", color3: "transparent", color4: "transparent" } as const;
      expect(at(style, { ...one, color5: "transparent" }).play(0.02).uCount).toEqual([1]);
    }
  });

  it("draws in new colours when the theme changes", () => {
    const { scene, play } = at("lines");
    expect(play(0).uColors?.slice(0, 3)).not.toEqual([1, 0, 0]);
    scene.palette.colors[0] = [255, 0, 0];
    expect(play(0).uColors?.slice(0, 3)).toEqual([1, 0, 0]);
  });

  it("shows a still version in the same colours without WebGL2, and logs nothing", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const error = vi.spyOn(console, "error");
    for (const style of styles) {
      const { unmount } = render(<KolamFlow style={style} color="accent" data-testid="box" />);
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

    it(`${style}: unfolds once, or is there from the start`, () => {
      const { play } = at(style);
      const early = play(0.1).uDraw?.[0] ?? 1;
      expect(early).toBeLessThan(0.5);
      expect(play(4).uDraw).toEqual([1]);
      expect(at(style, { entrance: false }).play(0).uDraw).toEqual([1]);
    });
  }

  it("fibres: the sharp depth moves to the ribbon under the pointer", () => {
    const sharp = (y: number) => {
      const { play } = at("fibres", {}, { pointer: { ...pointer, x: 360, y } });
      // It eases there from one frame to the next.
      for (let frame = 0; frame < 60; frame++) play(0.04);
      return play(0.04).uSpace?.[3] ?? 0;
    };
    expect(sharp(40)).toBeLessThan(-0.3);
    expect(sharp(360)).toBeGreaterThan(0.3);
  });
});
