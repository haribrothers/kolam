import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import type { CreatePainter } from "../../lib/background/background";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { shaderAt } from "../../test/gl";

import { ColourWash } from ".";
import { createBlinds } from "./colour-wash-blinds.engine";
import { createFlow } from "./colour-wash-flow.engine";
import { createPools } from "./colour-wash-pools.engine";
import { controls } from "./controls";
import { controlsByStyle } from "./looks";
import { colourWashHomes, colourWashPresets } from "./presets";
import { type ColourWashLook, colourWashDefaults, colourWashStill } from "./styles";

type Style = ColourWashLook["style"];
const engines: Record<Style, CreatePainter<ColourWashLook>> = {
  flow: createFlow,
  pools: createPools,
  blinds: createBlinds,
};
const styles = Object.keys(engines) as Style[];
/** The look a style opens with: its own preset over the defaults. */
const home = (style: Style): ColourWashLook => ({
  ...colourWashDefaults,
  ...(colourWashPresets[colourWashHomes[style]] as Partial<ColourWashLook>),
  style,
});
const at = (
  style: Style,
  look: Partial<ColourWashLook> = {},
  around: Parameters<typeof shaderAt<ColourWashLook>>[3] = {},
) => shaderAt<ColourWashLook>(engines[style], controls, { ...home(style), ...look }, around);
const pointer = { x: 200, y: 100, vx: 0, vy: 0, inside: true };

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

describe("US-MOT-72 ColourWash", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <ColourWash data-testid="box">
        <h2>Colour, gently</h2>
      </ColourWash>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(screen.getByRole("heading", { name: "Colour, gently" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen, in a hidden tab and when paused, and is still with reduced motion", () => {
    const { rerender, unmount } = render(<ColourWash data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    rerender(<ColourWash paused data-testid="box" />);
    expect(box()).toHaveAttribute("data-paused");
    rerender(<ColourWash data-testid="box" />);
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<ColourWash data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers at least 2 presets for each style, the first of all its defaults, and each whole", () => {
    const all = Object.entries<Partial<ColourWashLook>>(colourWashPresets);
    for (const style of styles) {
      const own = all.filter(([, preset]) => (preset.style ?? "flow") === style);
      expect(own.length, style).toBeGreaterThanOrEqual(2);
      const [name, first = {}] = own.find(([one]) => one === colourWashHomes[style]) ?? [];
      expect(name, style).toBeDefined();
      // What a preset leaves open is taken from the style's own preset, so it states all of that.
      for (const [other, preset] of own)
        expect(Object.keys(preset), other).toEqual(expect.arrayContaining(Object.keys(first)));
    }
    expect(Object.values(colourWashPresets)[0]).toEqual({});
    expect(controls.parse({})).toMatchObject(colourWashDefaults);
  });

  it("shows the folded gradient, or the style its prop or its preset names", () => {
    const { rerender } = render(<ColourWash data-testid="box" />);
    const shown = () => screen.getByTestId("box").dataset.wash;
    expect(shown()).toBe("flow");
    rerender(<ColourWash style="blinds" data-testid="box" />);
    expect(shown()).toBe("blinds");
    rerender(<ColourWash preset="lamp-oil" data-testid="box" />);
    expect(shown()).toBe("pools");
    rerender(<ColourWash preset="lamp-oil" style="flow" data-testid="box" />);
    expect(shown()).toBe("flow");
  });

  it("keeps the controls of a group together, so the playground shows each heading once", () => {
    const groups = Object.values(controls.shape).map((one) => one.meta()?.group);
    const headings = groups.filter((group, i) => group !== groups[i - 1]);
    expect(new Set(headings).size).toBe(headings.length);
  });

  it("gives the playground only the controls each style uses", () => {
    const own: Record<Style, string[]> = {
      flow: ["type", "angle", "bands", "softness", "fold", "scale", "satin"],
      pools: [
        ...["blend", "count", "size", "reach", "stickiness", "stretch", "wobble", "outline"],
        ...["lineWidth", "ringCount", "pointerColor", "motion"],
      ],
      blinds: [
        ...["angle", "slats", "minSlatWidth", "litEdge", "relief", "recede", "bend", "mirror"],
        ...["lightColor", "lightSize", "lightSoftness", "shine", "glow", "sway", "colorSpeed"],
        ...["idleLight", "slatTurn"],
      ],
    };
    const some = new Set(Object.values(own).flat());
    for (const style of styles) {
      const shown = controlsByStyle[style] ?? [];
      expect(shown.filter((name) => some.has(name)).sort(), style).toEqual([...own[style]].sort());
      for (const every of ["color1", "color5", "strength", "contrast", "grain", "speed", "seed"])
        expect(shown, style).toContain(every);
    }
  });

  it("uses theme colours and leaves out those that are transparent", () => {
    for (const style of styles) {
      const all = { color2: "chart-2", color3: "chart-3", color4: "chart-4", color5: "chart-5" };
      expect(at(style, all as Partial<ColourWashLook>).play(0).uCount, style).toEqual([5]);
      const { play } = at(style, {
        color2: "transparent",
        color3: "chart-3",
        color4: "transparent",
        color5: "transparent",
      });
      expect(play(0).uCount, style).toEqual([2]);
    }
  });

  it("shows a still version without WebGL2, different for each style, and logs nothing", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const error = vi.spyOn(console, "error");
    const warn = vi.spyOn(console, "warn");
    for (const style of styles) {
      const { unmount } = render(<ColourWash style={style} data-testid="box" />);
      const box = screen.getByTestId("box");
      act(() => observeScreen.show(box));
      await waitFor(() => expect(box.querySelector("[data-fallback]")).not.toBeNull());
      expect(box.querySelector("canvas")).toBeNull();
      unmount();
    }
    const still = styles.map((style) => colourWashStill(home(style)).backgroundImage);
    expect(new Set(still).size).toBe(styles.length);
    for (const picture of still) expect(picture).toContain("var(--");
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  it("flow: a drag pulls the colours along, and they flow back", () => {
    const here = at("flow", {}, { pointer });
    here.play(0.3);
    const moved = () => Math.max(...(here.log.uniforms.uDrags ?? []).map(Math.abs));
    const rest = moved();
    for (let i = 0; i < 12; i++) {
      here.scene.pointer = { ...pointer, x: 200 + i * 15 };
      here.play(0.04);
    }
    expect(moved()).toBeGreaterThan(rest);
  });

  it("pools: lean away from the pointer, and come back", () => {
    const { play, scene } = at("pools", { speed: 0, entrance: false });
    const near = () => {
      const drops = play(0.02).uDrops ?? [];
      return Math.min(
        ...Array.from({ length: 6 }, (_, i) =>
          Math.hypot((drops[i * 4 + 4] ?? 0) - 0.7, (drops[i * 4 + 5] ?? 0) - 0.6),
        ),
      );
    };
    play(2);
    const rest = near();
    scene.pointer = { x: 280, y: 240, vx: 0, vy: 0, inside: true };
    play(3);
    expect(near()).toBeGreaterThan(rest + 0.02);
    scene.pointer = { ...scene.pointer, inside: false };
    play(8);
    expect(near()).toBeCloseTo(rest, 1);
  });

  it("gooey pools: ten to fifteen drops, none wider than a quarter of the box, one at the pointer", () => {
    const { play } = at("pools", { blend: "gooey", entrance: false }, { pointer });
    const { uDrops = [], uMany = [] } = play(2);
    const [many = 0] = uMany;
    expect(many).toBeGreaterThanOrEqual(10);
    expect(many).toBeLessThanOrEqual(15);
    for (let i = 1; i <= many; i++) expect(uDrops[i * 4 + 2]).toBeLessThanOrEqual(0.25);
    expect(uDrops[0]).toBeCloseTo(0.5, 1);
    expect(uDrops[1]).toBeCloseTo(0.25, 1);
    expect(uDrops[2]).toBeGreaterThan(0.03);
  });

  it("gooey pools: a click throws the drops outward, and they come back", () => {
    const { play, painter, scene } = at("pools", {
      blend: "gooey",
      ...{ entrance: false, speed: 0 },
    });
    const far = () => {
      const { uDrops = [], uMany: [many = 0] = [] } = play(0.02);
      let sum = 0;
      for (let i = 1; i <= many; i++)
        sum += Math.hypot((uDrops[i * 4] ?? 0) - 1, (uDrops[i * 4 + 1] ?? 0) - 0.5);
      return sum / many;
    };
    const rest = far();
    painter.press?.(400, 200, scene);
    play(0.5);
    expect(far()).toBeGreaterThan(rest + 0.03);
    play(8);
    expect(far()).toBeCloseTo(rest, 1);
  });

  it("blinds: the light follows the pointer, then wanders, waits or goes home as it is told", () => {
    const lamp = (idleLight: ColourWashLook["idleLight"]) => {
      const { play, scene } = at("blinds", { idleLight }, { pointer });
      const x = () => play(3).uLamp?.[0] ?? 0;
      const followed = x();
      scene.pointer = { ...pointer, inside: false };
      return [followed, x(), x()];
    };
    for (const idle of ["wander", "center", "stay"] as const)
      expect(lamp(idle)[0], idle).toBeCloseTo(0.5, 1);
    expect(lamp("stay")[2]).toBeCloseTo(0.5, 1);
    expect(lamp("center")[2]).toBeCloseTo(1, 1);
    const [, one = 0, two = 0] = lamp("wander");
    expect(Math.abs(one - two)).toBeGreaterThan(0.02);
  });

  for (const style of styles) {
    it(`${style}: knows where the pointer and a click are, and eases back`, () => {
      const here = at(style, {}, { pointer });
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

    it(`${style}: leaves the pointer and the click alone when told to`, () => {
      const here = at(style, { followPointer: false, clickEffect: false }, { pointer });
      expect(here.play(1).uPointer?.[2]).toBe(0);
      here.painter.press?.(400, 100, here.scene);
      expect(here.play(0.4).uWaves?.every((value) => value === 0)).toBe(true);
    });

    it(`${style}: opens when it first shows, unless told not to`, () => {
      const opening = at(style);
      const open = () => opening.play(0.4).uOpen?.[0] ?? 0;
      const [first, second] = [open(), open()];
      expect(first).toBeGreaterThan(0);
      expect(first).toBeLessThan(second);
      expect(second).toBeLessThan(1);
      expect(opening.play(2).uOpen).toEqual([1]);
      expect(at(style, { entrance: false }).play(0.02).uOpen).toEqual([1]);
    });

    it(`${style}: holds one still frame with reduced motion, whole`, () => {
      const { play } = at(style, {}, { still: true, pointer });
      const first = structuredClone(play(0.02));
      expect(first.uOpen).toEqual([1]);
      expect(first.uPointer?.[2]).toBe(0);
      expect(play(3)).toEqual(first);
    });
  }
});
