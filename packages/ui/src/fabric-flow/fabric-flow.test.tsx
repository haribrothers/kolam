import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import type { CreatePainter } from "../../lib/background/background";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { shaderAt } from "../../test/gl";

import { FabricFlow } from ".";
import { controls } from "./controls";
import { createBends } from "./fabric-flow-bends.engine";
import { createDrape } from "./fabric-flow-drape.engine";
import { createIridescent } from "./fabric-flow-iridescent.engine";
import { createSatin } from "./fabric-flow-satin.engine";
import { createSheen } from "./fabric-flow-sheen.engine";
import { createSliced } from "./fabric-flow-sliced.engine";
import { createVeil } from "./fabric-flow-veil.engine";
import { controlsByStyle } from "./looks";
import { fabricFlowHomes, fabricFlowPresets } from "./presets";
import {
  type FabricFlowLook,
  fabricFlowColorCount,
  fabricFlowColors,
  fabricFlowDefaults,
  fabricFlowStill,
} from "./styles";

type Style = FabricFlowLook["style"];
const engines: Record<Style, CreatePainter<FabricFlowLook>> = {
  sheen: createSheen,
  satin: createSatin,
  sliced: createSliced,
  veil: createVeil,
  bends: createBends,
  iridescent: createIridescent,
  drape: createDrape,
};
const styles = Object.keys(engines) as Style[];
/** The look a style opens with: its own preset over the defaults. */
const home = (style: Style): FabricFlowLook => ({
  ...fabricFlowDefaults,
  ...(fabricFlowPresets[fabricFlowHomes[style]] as Partial<FabricFlowLook>),
  style,
});
const at = (
  style: Style,
  look: Partial<FabricFlowLook> = {},
  around: Parameters<typeof shaderAt<FabricFlowLook>>[3] = {},
) => shaderAt<FabricFlowLook>(engines[style], controls, { ...home(style), ...look }, around);
const pointer = { x: 200, y: 100, vx: 0, vy: 0, inside: true };

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

describe("US-MOT-46 FabricFlow", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <FabricFlow data-testid="box">
        <h2>Six yards, woven by hand</h2>
      </FabricFlow>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(screen.getByRole("heading", { name: "Six yards, woven by hand" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen, in a hidden tab and when paused, and is still with reduced motion", () => {
    const { rerender, unmount } = render(<FabricFlow data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    rerender(<FabricFlow paused data-testid="box" />);
    expect(box()).toHaveAttribute("data-paused");
    rerender(<FabricFlow data-testid="box" />);
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<FabricFlow data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers at least 2 presets for each style, the first of all its defaults", () => {
    const named = Object.values(fabricFlowPresets).map(
      (preset: Partial<FabricFlowLook>) => preset.style ?? "sheen",
    );
    for (const style of styles) {
      expect(named.filter((one) => one === style).length, style).toBeGreaterThanOrEqual(2);
      const first: Partial<FabricFlowLook> = fabricFlowPresets[fabricFlowHomes[style]];
      expect(first.style ?? "sheen").toBe(style);
    }
    expect(Object.values(fabricFlowPresets)[0]).toEqual({});
    expect(controls.parse({})).toMatchObject(fabricFlowDefaults);
  });

  it("shows the sheen, or the style its prop or its preset names", () => {
    const { rerender } = render(<FabricFlow data-testid="box" />);
    const shown = () => screen.getByTestId("box").dataset.cloth;
    expect(shown()).toBe("sheen");
    rerender(<FabricFlow style="veil" data-testid="box" />);
    expect(shown()).toBe("veil");
    rerender(<FabricFlow preset="indigo-shawl" data-testid="box" />);
    expect(shown()).toBe("drape");
    rerender(<FabricFlow preset="indigo-shawl" style="bends" data-testid="box" />);
    expect(shown()).toBe("bends");
  });

  it("gives the playground only the controls each style uses", () => {
    const own: Record<Style, string[]> = {
      sheen: ["angle", "depth", "shine", "shineColor", "foldCount", "ripple", "sway"],
      satin: [
        ...["horizonColor", "crestColor", "height", "duneSize", "duneShape", "swell", "turbulence"],
        ...["tilt", "eyeHeight", "zoom", "haze", "relief", "lightAngle", "shine", "lean"],
      ],
      sliced: [
        ...["waveLayers", "spacing", "barWidth", "ribbonHeight", "spread", "waveHeight"],
        ...["waveCount", "recede", "curve", "blur", "position", "angle", "cuts", "reverse"],
      ],
      veil: ["angle", "flow", "bend", "shine"],
      bends: ["angle", "turn", "ribbonWidth", "ribbonCount", "bend", "detail", "lean"],
      iridescent: [
        ...["hueShift", "saturation", "contrast", "detail", "bend", "angle", "stir", "lean"],
        "shine",
      ],
      drape: ["heading", "twist", "fold", "softness", "shine"],
    };
    const some = new Set(Object.values(own).flat());
    for (const style of styles) {
      const shown = controlsByStyle[style] ?? [];
      expect(shown.filter((name) => some.has(name)).sort(), style).toEqual([...own[style]].sort());
      for (const shared of ["brightness", "speed", "scale", "grain", "quality", "clickEffect"])
        expect(shown, style).toContain(shared);
      expect(shown.filter((name) => /^color\d?$/.test(name))).toHaveLength(
        fabricFlowColorCount[style],
      );
    }
  });

  it("uses theme colours, as many as the style takes, and leaves out one that is transparent", () => {
    for (const style of styles) {
      const every: Partial<FabricFlowLook> = {
        color2: "chart-1",
        color3: "chart-2",
        color4: "chart-3",
        color5: "chart-4",
      };
      const look = { ...home(style), ...every };
      expect(fabricFlowColors(look), style).toHaveLength(fabricFlowColorCount[style]);
      for (const color of fabricFlowColors(look)) expect(color).toMatch(/^var\(--/);
      expect(at(style, every).play(0.02).uCount, style).toEqual([fabricFlowColorCount[style]]);
      const { uCount } = at(style, { ...every, color2: "transparent" }).play(0.02);
      expect(uCount, style).toEqual([fabricFlowColorCount[style] - 1]);
    }
  });

  it("shows a still version without WebGL2, different for each style, and logs nothing", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const error = vi.spyOn(console, "error");
    const warn = vi.spyOn(console, "warn");
    for (const style of styles) {
      const { unmount } = render(<FabricFlow style={style} data-testid="box" />);
      const box = screen.getByTestId("box");
      act(() => observeScreen.show(box));
      await waitFor(() => expect(box.querySelector("[data-fallback]")).not.toBeNull());
      expect(box.querySelector("canvas")).toBeNull();
      unmount();
    }
    const still = styles.map((style) => fabricFlowStill(home(style)).backgroundImage);
    expect(new Set(still).size).toBe(styles.length);
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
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
      const after = here.play(6);
      expect(after.uPointer?.[2]).toBeLessThan(0.01);
      expect(after.uDrag?.every((value) => Math.abs(value) < 0.01)).toBe(true);
      expect(after.uWaves?.every((value) => value === 0)).toBe(true);
    });

    it(`${style}: leaves the pointer and the click alone when told to`, () => {
      const here = at(style, { followPointer: false, clickEffect: false }, { pointer });
      expect(here.play(1).uPointer?.[2]).toBe(0);
      here.painter.press?.(400, 100, here.scene);
      expect(here.play(0.4).uWaves?.every((value) => value === 0)).toBe(true);
    });

    it(`${style}: unfolds when it first shows, unless told not to`, () => {
      const opening = at(style);
      const open = () => opening.play(0.6).uOpen?.[0] ?? 0;
      const [first, second] = [open(), open()];
      expect(first).toBeGreaterThan(0);
      expect(first).toBeLessThan(second);
      expect(second).toBeLessThan(1);
      expect(opening.play(1).uOpen).toEqual([1]);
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

  it("folds the dunes and the drape from sheets fine enough to look smooth", () => {
    for (const style of ["satin", "drape"] as const) {
      const { play, log } = at(style);
      play(0.02);
      expect(log.instances, style).toBeGreaterThan(80);
    }
  });
});
