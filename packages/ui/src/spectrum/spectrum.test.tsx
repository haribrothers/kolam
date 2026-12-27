import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import type { CreatePainter } from "../../lib/background/background";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { shaderAt } from "../../test/gl";

import { Spectrum } from ".";
import { controls } from "./controls";
import { controlsByStyle } from "./looks";
import { spectrumHomes, spectrumPresets } from "./presets";
import { createBurst } from "./spectrum-burst.engine";
import { createMosaic } from "./spectrum-mosaic.engine";
import { createPyramid } from "./spectrum-pyramid.engine";
import { createRefract } from "./spectrum-refract.engine";
import { createShards } from "./spectrum-shards.engine";
import { type SpectrumLook, spectrumDefaults } from "./styles";

type Style = SpectrumLook["style"];
const engines: Record<Style, CreatePainter<SpectrumLook>> = {
  pyramid: createPyramid,
  burst: createBurst,
  mosaic: createMosaic,
  shards: createShards,
  refract: createRefract,
};
const styles = Object.keys(engines) as Style[];
const at = (
  style: Style,
  look: Partial<SpectrumLook> = {},
  around: Parameters<typeof shaderAt<SpectrumLook>>[3] = {},
) =>
  shaderAt<SpectrumLook>(
    engines[style],
    controls,
    { ...(spectrumPresets[spectrumHomes[style]] as Partial<SpectrumLook>), style, ...look },
    around,
  );
const pointer = { x: 200, y: 100, vx: 0, vy: 0, inside: true };

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

describe("US-MOT-54 Spectrum", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <Spectrum data-testid="box">
        <h2>One idea, every colour</h2>
      </Spectrum>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(screen.getByRole("heading", { name: "One idea, every colour" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen, in a hidden tab and when paused, and is still with reduced motion", () => {
    const { rerender, unmount } = render(<Spectrum data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    rerender(<Spectrum paused data-testid="box" />);
    expect(box()).toHaveAttribute("data-paused");
    rerender(<Spectrum data-testid="box" />);
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<Spectrum data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers at least 2 presets for each style, the first of all its defaults", () => {
    const named = Object.values(spectrumPresets).map(
      (preset: Partial<SpectrumLook>) => preset.style ?? "pyramid",
    );
    for (const style of styles) {
      expect(named.filter((one) => one === style).length, style).toBeGreaterThanOrEqual(2);
      const home: Partial<SpectrumLook> = spectrumPresets[spectrumHomes[style]];
      expect(home.style ?? "pyramid").toBe(style);
    }
    expect(Object.values(spectrumPresets)[0]).toEqual({});
    expect(controls.parse({})).toMatchObject(spectrumDefaults);
  });

  it("shows the pyramid, or the style its prop or its preset names", () => {
    const { rerender } = render(<Spectrum data-testid="box" />);
    const shown = () => screen.getByTestId("box").dataset.light;
    expect(shown()).toBe("pyramid");
    rerender(<Spectrum style="refract" data-testid="box" />);
    expect(shown()).toBe("refract");
    rerender(<Spectrum preset="thikri-wall" data-testid="box" />);
    expect(shown()).toBe("mosaic");
    rerender(<Spectrum preset="thikri-wall" style="burst" data-testid="box" />);
    expect(shown()).toBe("burst");
  });

  it("gives the playground only the controls each style uses", () => {
    const own: Record<Style, string[]> = {
      pyramid: ["turn", "scale", "height", "baseWidth", "glow", "bands"],
      burst: ["turn", "zoom", "rayWidth", "rays", "bend", "twist", "flow", "core", "glow"],
      mosaic:
        "tileSize gap roundness bevel rotation scatter tileTilt swirl ripple bands softness glitter sheen tileColor metalColor range print printSize".split(
          " ",
        ),
      shards:
        "count shardSize material placement spread twist billow scale depthBlur glow markers lean holdToGather".split(
          " ",
        ),
      refract: ["spread", "position", "softness"],
    };
    const some = new Set(Object.values(own).flat());
    for (const style of styles) {
      expect(controlsByStyle[style]?.filter((prop) => some.has(prop)).sort(), style).toEqual(
        [...own[style]].sort(),
      );
      for (const prop of ["color5", "hueShift", "saturation", "offsetX", "seed", "catchUp"])
        expect(controlsByStyle[style], style).toContain(prop);
    }
  });

  it("draws over a thousand splinters, or as many as are asked for", () => {
    const drawn = (look: Partial<SpectrumLook>) => {
      // The marks are drawn after the splinters, so they are off to count.
      const { play, log } = at("shards", { markers: "none", ...look });
      play(0.1);
      return log.instances;
    };
    expect(drawn({})).toBe(1300);
    expect(drawn({ count: 300 })).toBe(300);
  });

  it("splits into five colours and leaves out the transparent ones", () => {
    for (const style of styles) {
      const five = { color: "chart-1", color2: "chart-2", color3: "chart-3" } as const;
      expect(
        at(style, { ...five, color4: "chart-4", color5: "chart-5" }).play(0.02).uCount,
        style,
      ).toEqual([5]);
      expect(
        at(style, { ...five, color4: "transparent", color5: "transparent" }).play(0.02).uCount,
        style,
      ).toEqual([3]);
    }
  });

  it("turns its colours round the wheel and makes them grey", () => {
    const { scene, play } = at("pyramid");
    scene.palette.colors[0] = [255, 0, 0];
    const first = (more: Partial<SpectrumLook>) => {
      Object.assign(scene.settings, more);
      return play(0).uColors?.slice(0, 3) ?? [];
    };
    expect(first({}).map((one) => Math.round(one * 100))).toEqual([100, 0, 0]);
    const turned = first({ hueShift: 120 });
    expect(turned[1]).toBeCloseTo(1, 1);
    expect(turned[0]).toBeCloseTo(0, 1);
    const grey = first({ hueShift: 0, saturation: 0 });
    expect(Math.max(...grey) - Math.min(...grey)).toBeCloseTo(0);
  });

  it("shows a still version in the same colours without WebGL2, and logs nothing", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const error = vi.spyOn(console, "error");
    for (const style of styles) {
      const { unmount } = render(<Spectrum style={style} color="accent" data-testid="box" />);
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

  it("catches up with the pointer as slowly as it is told", () => {
    const place = (catchUp: number) => {
      const { play, scene } = at("pyramid", { catchUp }, { pointer });
      play(0.2);
      scene.pointer = { ...pointer, x: 600 };
      return play(0.1).uPointer?.[0] ?? 0;
    };
    expect(place(0.02)).toBeGreaterThan(1.4);
    expect(place(1)).toBeLessThan(0.7);
  });

  it("shards: a press can be held to gather them, unless that is off", () => {
    const { painter, scene, play } = at("shards", {}, { pointer });
    play(0.2);
    expect(painter.press?.(200, 100, scene)).toBe(true);
    scene.settings.holdToGather = false;
    expect(painter.press?.(200, 100, scene)).toBe(false);
    const other = at("mosaic");
    expect(other.painter.press?.(200, 100, other.scene)).toBe(false);
  });

  it("pyramid: turns by itself, with the pointer only, or not at all", () => {
    const moved = (turn: SpectrumLook["turn"], name: "uFaces" | "uTip") => {
      const { play } = at("pyramid", { turn });
      const start = [...(play(0.02)[name] ?? [])];
      const later = play(3)[name] ?? [];
      return Math.max(...start.map((one, i) => Math.abs((later[i] ?? 0) - one)));
    };
    expect(moved("around", "uFaces")).toBeGreaterThan(0.2);
    expect(moved("around", "uTip")).toBe(0);
    expect(moved("tumble", "uTip")).toBeGreaterThan(0.1);
    for (const turn of ["none", "pointer"] as const) expect(moved(turn, "uFaces")).toBe(0);
  });

  it("pyramid: its sides run past both sides of the box at every moment of a turn", () => {
    const { play } = at("pyramid");
    let [least, narrowest, widest] = [9, 9, 0];
    for (let step = 0; step < 60; step++) {
      const [left = 0, right = 0, from = 0, to = 0] = play(0.5).uFaces ?? [];
      least = Math.min(least, -left, right);
      narrowest = Math.min(narrowest, to - from);
      widest = Math.max(widest, to - from);
    }
    // The box is twice as wide as it is high, so 1 is its side.
    expect(least).toBeGreaterThan(1.05);
    // The two edges between them slide apart and cross.
    expect(narrowest).toBeLessThan(0.15);
    expect(widest).toBeGreaterThan(1);
  });
});
