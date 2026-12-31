import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import type { CreatePainter } from "../../lib/background/background";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { shaderAt } from "../../test/gl";

import { DawnGlow } from ".";
import { controls } from "./controls";
import { createCurtain } from "./dawn-glow-curtain.engine";
import { createWave } from "./dawn-glow-wave.engine";
import { controlsByShape } from "./looks";
import { dawnGlowHomes, dawnGlowPresets } from "./presets";
import { type DawnGlowLook, dawnGlowDefaults, dawnGlowStill } from "./styles";

type Shape = DawnGlowLook["shape"];
type Drawn = Exclude<Shape, "bands">;
const engines: Record<Drawn, CreatePainter<DawnGlowLook>> = {
  curtain: createCurtain,
  wave: createWave,
};
const drawn = Object.keys(engines) as Drawn[];
const shapes: Shape[] = [...drawn, "bands"];
/** The look a shape opens with: its own preset over the defaults. */
const home = (shape: Shape): DawnGlowLook => ({
  ...dawnGlowDefaults,
  ...(dawnGlowPresets[dawnGlowHomes[shape]] as Partial<DawnGlowLook>),
  shape,
});
const at = (
  shape: Drawn,
  look: Partial<DawnGlowLook> = {},
  around: Parameters<typeof shaderAt<DawnGlowLook>>[3] = {},
) => shaderAt<DawnGlowLook>(engines[shape], controls, { ...home(shape), ...look }, around);
const pointer = { x: 200, y: 100, vx: 0, vy: 0, inside: true };

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

const light = () =>
  screen.getByTestId("box").querySelector<HTMLElement>("[aria-hidden=true] > div");

describe("US-MOT-72 DawnGlow", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <DawnGlow data-testid="box">
        <h2>Up with the sun</h2>
      </DawnGlow>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(screen.getByRole("heading", { name: "Up with the sun" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen, in a hidden tab and when paused, and is still with reduced motion", () => {
    const { rerender, unmount } = render(<DawnGlow data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    rerender(<DawnGlow paused data-testid="box" />);
    expect(box()).toHaveAttribute("data-paused");
    rerender(<DawnGlow data-testid="box" />);
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<DawnGlow data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers at least 2 presets for each shape, the first of all its defaults, and each whole", () => {
    const all = Object.entries<Partial<DawnGlowLook>>(dawnGlowPresets);
    for (const shape of shapes) {
      const own = all.filter(([, preset]) => (preset.shape ?? "curtain") === shape);
      expect(own.length, shape).toBeGreaterThanOrEqual(2);
      const [name, first = {}] = own.find(([one]) => one === dawnGlowHomes[shape]) ?? [];
      expect(name, shape).toBeDefined();
      // What a preset leaves open is taken from the shape's own preset, so it states all of that.
      for (const [other, preset] of own)
        expect(Object.keys(preset), other).toEqual(expect.arrayContaining(Object.keys(first)));
    }
    expect(Object.values(dawnGlowPresets)[0]).toEqual({});
    expect(controls.parse({})).toMatchObject(dawnGlowDefaults);
  });

  it("shows the curtain, or the shape its prop or its preset names", () => {
    const { rerender } = render(<DawnGlow data-testid="box" />);
    const shown = () => screen.getByTestId("box").dataset.glow;
    expect(shown()).toBe("curtain");
    rerender(<DawnGlow shape="wave" data-testid="box" />);
    expect(shown()).toBe("wave");
    rerender(<DawnGlow preset="evening-tide" data-testid="box" />);
    expect(shown()).toBe("bands");
    expect(screen.getByTestId("box").querySelector("canvas")).toBeNull();
    rerender(<DawnGlow preset="evening-tide" shape="curtain" data-testid="box" />);
    expect(shown()).toBe("curtain");
  });

  it("keeps the controls of a group together, so the playground shows each heading once", () => {
    const groups = Object.values(controls.shape).map((one) => one.meta()?.group);
    const headings = groups.filter((group, i) => group !== groups[i - 1]);
    expect(new Set(headings).size).toBe(headings.length);
  });

  it("gives the playground only the controls each shape uses", () => {
    const own: Record<Shape, string[]> = {
      curtain: ["origin", "height", "waveHeight", "softness", "layers", "quality", "clickEffect"],
      wave: [
        ...["position", "waveHeight", "ripple", "detail", "spread", "tilt", "layerOffset"],
        ...["rainbow", "colorSpeed", "quality", "clickEffect"],
      ],
      bands: ["origin", "angle", "bands", "intensity"],
    };
    const some = new Set(Object.values(own).flat());
    for (const shape of shapes) {
      const shown = controlsByShape[shape] ?? [];
      expect(shown.filter((name) => some.has(name)).sort(), shape).toEqual([...own[shape]].sort());
      for (const every of ["scale", "color1", "color5", "brightness", "glow", "speed", "seed"])
        expect(shown, shape).toContain(every);
    }
  });

  it("uses theme colours and leaves out those that are transparent", () => {
    for (const shape of drawn) {
      const { play } = at(shape, { color2: "transparent", color5: "transparent" });
      expect(play(0).uCount, shape).toEqual([3]);
    }
  });

  it("shows a still version without WebGL2, different for each shape, and logs nothing", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const error = vi.spyOn(console, "error");
    const warn = vi.spyOn(console, "warn");
    for (const shape of drawn) {
      const { unmount } = render(<DawnGlow shape={shape} data-testid="box" />);
      const box = screen.getByTestId("box");
      act(() => observeScreen.show(box));
      await waitFor(() => expect(box.querySelector("[data-fallback]")).not.toBeNull());
      expect(box.querySelector("canvas")).toBeNull();
      unmount();
    }
    const still = drawn.map((shape) => dawnGlowStill(home(shape)).backgroundImage);
    expect(new Set(still).size).toBe(drawn.length);
    for (const picture of still) expect(picture).toContain("var(--");
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  it("lets an app drive its movement with progress", () => {
    const { scene, play } = at("curtain", { progress: 0 });
    const first = play(0.5).uClock?.[0] ?? 0;
    expect(play(2).uClock).toEqual([first]);
    scene.settings = { ...scene.settings, progress: 0.5 };
    expect(play(0).uClock?.[0]).toBeGreaterThan(first);
  });

  it("bands: drift slowly in theme colours, still with reduced motion (US-MOT-26)", () => {
    const { unmount } = render(<DawnGlow shape="bands" data-testid="box" />);
    expect(light()?.firstElementChild?.firstElementChild).toHaveClass(
      "[animation-duration:calc(var(--duration-ambient,calc(var(--duration-trace)*10))/var(--k-speed))]",
    );
    unmount();
    systemReduces(true);
    render(<DawnGlow shape="bands" data-testid="box" />);
    expect(screen.getByTestId("box")).toHaveAttribute("data-still");
    expect(light()?.firstElementChild).toHaveClass("group-data-still/glow:animate-none");
  });

  it('bands: halve their strength with intensity="soft" (US-MOT-26)', () => {
    const { rerender } = render(<DawnGlow shape="bands" data-testid="box" />);
    const normal = Number(light()?.style.opacity);
    rerender(<DawnGlow shape="bands" intensity="soft" data-testid="box" />);
    expect(Number(light()?.style.opacity)).toBe(normal / 2);
  });

  for (const shape of drawn) {
    it(`${shape}: knows where the pointer and a click are, and eases back`, () => {
      const here = at(shape, {}, { pointer });
      const touched = here.play(1).uPointer ?? [];
      expect(touched[0]).toBeCloseTo(0.5, 1);
      expect(touched[1]).toBeCloseTo(0.25, 1);
      expect(touched[2]).toBeGreaterThan(0.9);
      here.painter.press?.(400, 100, here.scene);
      expect(here.play(0.4).uWaves?.slice(0, 2)).toEqual([1, 0.25]);
      here.scene.pointer = { ...pointer, inside: false };
      const after = here.play(6);
      expect(after.uPointer?.[2]).toBeLessThan(0.01);
      expect(after.uWaves?.every((value) => value === 0)).toBe(true);
    });

    it(`${shape}: leaves the pointer and the click alone when told to`, () => {
      const here = at(shape, { followPointer: false, clickEffect: false }, { pointer });
      expect(here.play(1).uPointer?.[2]).toBe(0);
      here.painter.press?.(400, 100, here.scene);
      expect(here.play(0.4).uWaves?.every((value) => value === 0)).toBe(true);
    });

    it(`${shape}: opens when it first shows, unless told not to`, () => {
      const opening = at(shape);
      const open = () => opening.play(0.4).uOpen?.[0] ?? 0;
      const [first, second] = [open(), open()];
      expect(first).toBeGreaterThan(0);
      expect(first).toBeLessThan(second);
      expect(second).toBeLessThan(1);
      expect(opening.play(2).uOpen).toEqual([1]);
      expect(at(shape, { entrance: false }).play(0.02).uOpen).toEqual([1]);
    });

    it(`${shape}: holds one still frame with reduced motion, whole`, () => {
      const { play } = at(shape, {}, { still: true, pointer });
      const first = structuredClone(play(0.02));
      expect(first.uOpen).toEqual([1]);
      expect(first.uPointer?.[2]).toBe(0);
      expect(play(3)).toEqual(first);
    });
  }
});
