import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import type { CreatePainter } from "../../lib/background/background";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { shaderAt } from "../../test/gl";
import { PulliRelief } from ".";
import { controls } from "./controls";
import { pulliReliefHomes, pulliReliefPresets } from "./presets";
import { createCloth } from "./pulli-relief-cloth.engine";
import { createCloud } from "./pulli-relief-cloud.engine";
import { createFlat } from "./pulli-relief-flat.engine";
import { createPond } from "./pulli-relief-pond.engine";
import { createSea } from "./pulli-relief-sea.engine";
import type { PulliReliefLook } from "./styles";

type Surface = PulliReliefLook["surface"];
const engines: Record<Surface, CreatePainter<PulliReliefLook>> = {
  cloth: createCloth,
  sea: createSea,
  pond: createPond,
  cloud: createCloud,
  flat: createFlat,
};
const surfaces = Object.keys(engines) as Surface[];

/** A surface at work with the settings of the preset made for it. */
const at = (
  more: Partial<PulliReliefLook> = {},
  around?: Parameters<typeof shaderAt<PulliReliefLook>>[3],
) => {
  const surface = more.surface ?? "cloth";
  const home: Partial<PulliReliefLook> = pulliReliefPresets[pulliReliefHomes[surface]];
  return shaderAt(engines[surface], controls, { ...home, ...more }, around);
};
const pointer = { x: 200, y: 100, vx: 0, vy: 0, inside: true };
/** The rows of a list of vec4 that are in use: the last number is how strong each is. */
const inUse = (list: readonly number[] = []) =>
  Array.from({ length: list.length / 4 }, (_, i) => list.slice(i * 4, i * 4 + 4)).filter(
    (row) => (row[3] ?? 0) > 1e-6,
  );

beforeEach(() => {
  stubCanvas();
  // jsdom has none. The marks' light is drawn to an empty one.
  vi.stubGlobal("ImageData", class {});
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  observeScreen.reset();
});

describe("US-MOT-71 PulliRelief", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <PulliRelief data-testid="box">
        <h2>Woven by the river</h2>
      </PulliRelief>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none!", "-z-10");
    expect(screen.getByRole("heading", { name: "Woven by the river" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen and in a hidden tab, and marks itself still with reduced motion", () => {
    const { unmount } = render(<PulliRelief data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<PulliRelief data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers its eight presets, the first of them its defaults, and one made for each surface", () => {
    expect(Object.keys(pulliReliefPresets)).toEqual([
      "draped-silk",
      "marina-swell",
      "temple-pond",
      "loom-lines",
      "meter-wall",
      "lamp-wall",
      "monsoon-cloud",
      "mixed-marks",
    ]);
    expect(pulliReliefPresets["draped-silk"]).toEqual({});
    for (const surface of surfaces)
      expect(controls.parse(pulliReliefPresets[pulliReliefHomes[surface]]).surface).toBe(surface);
    // No two of them share both a mark and a surface with the same colour.
    const looks = Object.values(pulliReliefPresets).map((preset) => {
      const { mark, surface, color1 } = controls.parse(preset);
      return [mark, surface, color1].join();
    });
    expect(new Set(looks).size).toBe(looks.length);
  });

  it("shows the surface its prop or its preset names", () => {
    const { rerender } = render(<PulliRelief data-testid="box" />);
    const shown = () => screen.getByTestId("box").dataset.surface;
    expect(shown()).toBe("cloth");
    rerender(<PulliRelief preset="temple-pond" data-testid="box" />);
    expect(shown()).toBe("pond");
    rerender(<PulliRelief preset="temple-pond" surface="sea" data-testid="box" />);
    expect(shown()).toBe("sea");
  });

  it("has the cut-out word in the page as text, for screen readers only", () => {
    render(<PulliRelief cutout="Vanakkam" />);
    expect(screen.getByText("Vanakkam")).toHaveClass("sr-only");
  });

  it("shows a still version of each surface in its colours without WebGL2, and logs nothing", async () => {
    const error = vi.spyOn(console, "error");
    const warn = vi.spyOn(console, "warn");
    const masks = new Set<string>();
    for (const surface of surfaces) {
      const { unmount } = render(
        <PulliRelief surface={surface} color1="chart-2" data-testid="box" />,
      );
      const box = screen.getByTestId("box");
      act(() => observeScreen.show(box));
      await waitFor(() => expect(box.querySelector("[data-fallback]"), surface).not.toBeNull());
      expect(box.querySelector("canvas"), surface).toBeNull();
      const { style } = box.querySelector("[data-fallback]") as HTMLElement;
      expect(style.background, surface).toContain("var(--chart-2");
      masks.add(style.maskImage);
      unmount();
    }
    expect(masks.size).toBe(surfaces.length);
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });
});

describe("US-MOT-71 what pulli-relief draws", () => {
  it("draws at least 60 dots across a box 1,440 px wide, on whole canvas pixels", () => {
    for (const ratio of [1, 1.25, 2]) {
      const { play } = at({}, { width: 1440, height: 810, ratio });
      const { uCells = [], uGrid = [] } = play(0.02);
      expect(uCells[0], `at ${ratio}`).toBeGreaterThanOrEqual(120);
      expect(uGrid.every(Number.isInteger), `at ${ratio}`).toBe(true);
      vi.restoreAllMocks();
    }
  });

  it("draws a quarter as many marks of the same picture on a touch screen", () => {
    const marks = (coarse: boolean) => {
      const { play } = at({}, { coarse });
      const uniforms = structuredClone(play(0.02));
      vi.restoreAllMocks();
      return uniforms;
    };
    const [fine, coarse] = [marks(false), marks(true)];
    const count = ({ uCells = [] }: Record<string, number[]>) =>
      (uCells[0] ?? 0) * (uCells[1] ?? 0);
    expect(count(coarse) / count(fine)).toBeCloseTo(0.25, 2);
    expect([coarse.uShape, coarse.uTime]).toEqual([fine.uShape, fine.uTime]);
  });

  it("draws every surface, moving and still, with numbers only", () => {
    for (const surface of surfaces)
      for (const still of [false, true]) {
        const { play } = at({ surface }, { still });
        for (const [name, value] of Object.entries(play(0.1)))
          expect(value.every(Number.isFinite), `${surface} ${name}`).toBe(true);
        vi.restoreAllMocks();
      }
  });

  it("leaves a wake behind the pointer that settles over its trail", () => {
    const { play, scene } = at({ trail: 1 });
    for (let x = 200; x <= 500; x += 20) {
      scene.pointer = { ...pointer, x };
      play(0.04);
    }
    const strength = () =>
      inUse(play(0.02).uTrail).reduce((sum, [, , , strong = 0]) => sum + strong, 0);
    expect(inUse(play(0).uTrail).length).toBeGreaterThan(5);
    const fresh = strength();
    scene.pointer = { ...pointer, inside: false };
    play(0.5);
    const later = strength();
    expect(later).toBeLessThan(fresh);
    expect(later).toBeGreaterThan(0);
    play(3);
    expect(strength()).toBeLessThan(0.01);
    scene.pointer = pointer;
    scene.settings = { ...scene.settings, pointerEffect: "none" };
    play(0.5);
    expect(strength()).toBeLessThan(0.01);
  });

  it("sends one ring from a click, never a burst, and by itself when asked", () => {
    const { play, painter, scene } = at();
    const rings = () => inUse(play(0.2).uRings);
    expect(rings()).toEqual([]);
    painter.press?.(200, 100, scene);
    painter.press?.(210, 100, scene);
    const sent = rings();
    expect(sent).toHaveLength(1);
    expect([sent[0]?.[0], sent[0]?.[1]]).toEqual([-0.5, 0.25]);
    expect(rings()[0]?.[2]).toBeGreaterThan(sent[0]?.[2] ?? 0);
    play(7);
    scene.settings = { ...scene.settings, clickRing: false };
    painter.press?.(200, 100, scene);
    expect(rings()).toEqual([]);
    scene.settings = { ...scene.settings, autoRing: 1 };
    play(2.5);
    expect(rings().length).toBeGreaterThanOrEqual(2);
  });

  it("comes in over its entrance time, and is there at once in a still frame", () => {
    const begun = (uniforms: Record<string, number[]>) => uniforms.uStart?.[0] ?? -1;
    const { play } = at({ entranceTime: 2 });
    expect(begun(play(0.02))).toBeLessThan(0.05);
    expect(begun(play(1))).toBeCloseTo(0.5, 1);
    expect(begun(play(1.2))).toBe(1);
    vi.restoreAllMocks();
    expect(begun(at({ entrance: false }).play(0.02))).toBe(1);
    vi.restoreAllMocks();
    expect(begun(at({}, { still: true }).play(0))).toBe(1);
  });

  it("gives every option a part in its drawing", () => {
    // What is set elsewhere: by the component, or only over time.
    const elsewhere = /^(surface|ground|paused|entrance.*|clickRing|autoRing|cutoutSize|quiet.*)$/;
    const words: Record<string, string> = {
      mark: "ring",
      characters: ".#",
      shading: "lines",
      pointerEffect: "swell",
      cutout: "Vanakkam",
      fade: "top",
    };
    const drawnWith = (more: Partial<PulliReliefLook>) => {
      const { play, painter, scene } = at({ mark: "slat", markHeight: 1.5, drift: 0.5, ...more });
      scene.pointer = { ...pointer };
      play(0.3);
      scene.pointer = { ...pointer, x: 300 };
      painter.press?.(300, 100, scene);
      const uniforms = structuredClone(play(0.1));
      const colors = painter.colors(scene.settings);
      vi.restoreAllMocks();
      return JSON.stringify([uniforms, colors]);
    };
    const plain = drawnWith({});
    for (const [name, value] of Object.entries(controls.parse({}))) {
      if (elsewhere.test(name)) continue;
      const other = typeof value === "number" ? value * 1.5 + 1 : (words[name] ?? "chart-1");
      expect(drawnWith({ [name]: other }), name).not.toBe(plain);
    }
  });

  it("writes the cut-out word at its size, again only when it changes", () => {
    const { painter, scene, play } = at({ cutout: "Vanakkam" });
    const made = vi.spyOn(document, "createElement");
    play(0);
    expect(made.mock.calls.length).toBeGreaterThan(0);
    made.mockClear();
    painter.prepare?.(scene);
    expect(made).not.toHaveBeenCalled();
    scene.settings = { ...scene.settings, cutoutSize: 0.9 };
    painter.prepare?.(scene);
    expect(made).toHaveBeenCalledTimes(2);
    expect(play(0).uWord).toEqual([1]);
  });

  it("takes up where it stopped when its canvas is made again", () => {
    const first = at();
    const [time] = first.play(1).uTime ?? [];
    const saved = first.painter.save?.();
    vi.restoreAllMocks();
    const second = at();
    second.painter.restore?.(saved, second.scene);
    expect(second.play(0).uTime).toEqual([time]);
  });
});

describe("US-MOT-71 a slow graphics card", () => {
  /** A clock on which everything the card does takes `pace` ms. */
  const shareAt = async (pace: number, cell: number) => {
    const { painter, scene } = at({ cell });
    let time = 0;
    vi.spyOn(performance, "now").mockImplementation(() => {
      time += pace;
      return time;
    });
    await painter.ready?.(scene.settings);
    const { detail } = painter;
    vi.restoreAllMocks();
    stubCanvas();
    return typeof detail === "function" ? detail(scene.settings) : detail;
  };

  it("starts smaller only on a slow card, and keeps four pixels for each mark", async () => {
    expect(await shareAt(1, 10)).toBe(1);
    expect(await shareAt(40, 20)).toBeLessThan(0.3);
    expect(await shareAt(40, 10)).toBeCloseTo(0.4);
    expect(await shareAt(40, 3)).toBe(1);
  });

  it("comes down while frames keep coming late, and not for one late frame", () => {
    const { painter, scene } = at({ cell: 20 });
    const share = () =>
      typeof painter.detail === "function" ? painter.detail(scene.settings) : painter.detail;
    painter.advance(0.1, scene);
    expect(share()).toBe(1);
    for (let frame = 0; frame < 30; frame++) painter.advance(0.08, scene);
    expect(share()).toBeLessThan(1);
  });

  it("keeps its full picture on a card with time to spare, however busy the page is", async () => {
    const { painter, scene } = at({ cell: 20 });
    // The card answers in a millisecond, on a clock of its own, so a busy computer running the
    // tests can't make it look slow.
    let time = 0;
    vi.spyOn(performance, "now").mockImplementation(() => {
      time += 1;
      return time;
    });
    await painter.ready?.(scene.settings);
    vi.restoreAllMocks();
    stubCanvas();
    for (let frame = 0; frame < 30; frame++) painter.advance(0.08, scene);
    const { detail } = painter;
    expect(typeof detail === "function" ? detail(scene.settings) : detail).toBe(1);
  });
});
