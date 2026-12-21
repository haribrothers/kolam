import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import type { CreatePainter } from "../../lib/background/background";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { shaderAt } from "../../test/gl";

import { GlowOrb } from ".";
import { controls } from "./controls";
import { createFrame } from "./frame";
import { createFilaments } from "./glow-orb-filaments.engine";
import { createGlass } from "./glow-orb-glass.engine";
import { createHalo } from "./glow-orb-halo.engine";
import { createRings } from "./glow-orb-rings.engine";
import { createSoft } from "./glow-orb-soft.engine";
import { controlsByStyle } from "./looks";
import { glowOrbHomes, glowOrbPresets } from "./presets";
import { type GlowOrbLook, glowOrbDefaults, glowOrbStill } from "./styles";

type Style = GlowOrbLook["style"];
const engines: Record<Style, CreatePainter<GlowOrbLook>> = {
  soft: createSoft,
  halo: createHalo,
  glass: createGlass,
  filaments: createFilaments,
  rings: createRings,
};
const styles = Object.keys(engines) as Style[];
const states = ["idle", "listening", "thinking", "speaking"] as const;
/** The look a style opens with: its own preset over the defaults. */
const home = (style: Style): GlowOrbLook => ({
  ...glowOrbDefaults,
  ...(glowOrbPresets[glowOrbHomes[style]] as Partial<GlowOrbLook>),
  style,
});
const at = (
  style: Style,
  look: Partial<GlowOrbLook> = {},
  around: Parameters<typeof shaderAt<GlowOrbLook>>[3] = {},
) => shaderAt<GlowOrbLook>(engines[style], controls, { ...home(style), ...look }, around);
const pointer = { x: 200, y: 100, vx: 0, vy: 0, inside: true };

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

describe("US-MOT-54 GlowOrb", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <GlowOrb data-testid="box">
        <h2>How can I help?</h2>
      </GlowOrb>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(screen.getByRole("heading", { name: "How can I help?" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen, in a hidden tab and when paused, and is still with reduced motion", () => {
    const { rerender, unmount } = render(<GlowOrb data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    rerender(<GlowOrb paused data-testid="box" />);
    expect(box()).toHaveAttribute("data-paused");
    rerender(<GlowOrb data-testid="box" />);
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<GlowOrb data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers at least 2 presets for each style, the first of all its defaults, and each whole", () => {
    const all = Object.entries<Partial<GlowOrbLook>>(glowOrbPresets);
    for (const style of styles) {
      const own = all.filter(([, preset]) => (preset.style ?? "soft") === style);
      expect(own.length, style).toBeGreaterThanOrEqual(2);
      const [name, first = {}] = own.find(([one]) => one === glowOrbHomes[style]) ?? [];
      expect(name, style).toBeDefined();
      // What a preset leaves open is taken from the style's own preset, so it states all of that.
      for (const [other, preset] of own)
        expect(Object.keys(preset), other).toEqual(expect.arrayContaining(Object.keys(first)));
    }
    expect(Object.values(glowOrbPresets)[0]).toEqual({});
    expect(controls.parse({})).toMatchObject(glowOrbDefaults);
  });

  it("shows the cloud, or the style its prop or its preset names", () => {
    const { rerender } = render(<GlowOrb data-testid="box" />);
    const shown = () => screen.getByTestId("box").dataset.orb;
    expect(shown()).toBe("soft");
    rerender(<GlowOrb style="rings" data-testid="box" />);
    expect(shown()).toBe("rings");
    rerender(<GlowOrb preset="eclipse" data-testid="box" />);
    expect(shown()).toBe("halo");
    rerender(<GlowOrb preset="eclipse" style="glass" data-testid="box" />);
    expect(shown()).toBe("glass");
  });

  it("keeps the controls of a group together, so the playground shows each heading once", () => {
    const groups = Object.values(controls.shape).map((one) => one.meta()?.group);
    const headings = groups.filter((group, i) => group !== groups[i - 1]);
    expect(new Set(headings).size).toBe(headings.length);
  });

  it("gives the playground only the controls each style uses", () => {
    const own: Record<Style, string[]> = {
      soft: ["currents"],
      halo: ["bleed", "wobble", "tiltX", "tiltY", "highlight", "trail", "alwaysLit", "turnOnHover"],
      glass: [
        ...["rimThreads", "crackle", "dustCount", "dustShape", "fill", "depth", "flares", "sparks"],
        ...["haze", "dustMotion", "dustSpeed", "sway", "twinkle"],
      ],
      filaments: [
        ...["count", "height", "waviness", "thickness", "spread", "taper", "scale", "glass"],
        ...["glassSize", "refraction", "rim", "fringe", "energy"],
      ],
      rings: [
        ...["count", "thickness", "taper", "radius", "spacing", "rotation", "tilt", "fringe"],
        ...["motion", "expansion", "spin", "swell", "pointerLight", "parallax"],
      ],
    };
    const some = new Set(Object.values(own).flat());
    for (const style of styles) {
      const shown = controlsByStyle[style] ?? [];
      expect(shown.filter((name) => some.has(name)).sort(), style).toEqual([...own[style]].sort());
      for (const every of ["state", "level", "sensitivity", "size", "color", "color2", "color3"])
        expect(shown, style).toContain(every);
    }
  });

  it("shows a still version without WebGL2, different for each style, and logs nothing", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const error = vi.spyOn(console, "error");
    const warn = vi.spyOn(console, "warn");
    for (const style of styles) {
      const { unmount } = render(<GlowOrb style={style} data-testid="box" />);
      const box = screen.getByTestId("box");
      act(() => observeScreen.show(box));
      await waitFor(() => expect(box.querySelector("[data-fallback]")).not.toBeNull());
      expect(box.querySelector("canvas")).toBeNull();
      unmount();
    }
    const still = styles.map((style) => glowOrbStill(home(style)).background);
    expect(new Set(still).size).toBe(styles.length);
    for (const picture of still) expect(picture).toContain("var(--");
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  it("gives each state a still shape of its own without WebGL2", () => {
    const shapes = states.map((state) => glowOrbStill({ ...home("halo"), state }));
    expect(new Set(shapes.map((shape) => JSON.stringify(shape))).size).toBe(states.length);
  });

  it("eases between its four states instead of jumping, in every style", () => {
    for (const style of styles) {
      const { scene, play } = at(style);
      expect(play(0.02).uMood, style).toEqual([1, 0, 0, 0]);
      scene.settings = { ...scene.settings, state: "thinking" };
      const [idle = 0, , thinking = 0] = play(0.2).uMood ?? [];
      expect(idle, style).toBeGreaterThan(0.2);
      expect(thinking, style).toBeGreaterThan(0.2);
      expect(play(3).uMood?.[2], style).toBeCloseTo(1);
    }
  });

  it("follows level as the voice changes, easing after it, as strongly as sensitivity says", () => {
    const { scene, play } = at("soft", { state: "speaking", level: 0 });
    expect(play(1).uLevel?.[0]).toBe(0);
    scene.settings = { ...scene.settings, level: 1 };
    expect(play(0.04).uLevel?.[0]).toBeLessThan(0.7);
    expect(play(1).uLevel?.[0]).toBeCloseTo(1);
    scene.settings = { ...scene.settings, sensitivity: 0.5 };
    expect(play(1).uLevel?.[0]).toBeCloseTo(0.5);
  });

  it("keeps a rhythm of its own when no level is given", () => {
    const { play } = at("halo", { state: "speaking", level: -1 });
    const heard = Array.from({ length: 12 }, () => play(0.2).uLevel?.[0] ?? 0);
    expect(Math.max(...heard) - Math.min(...heard)).toBeGreaterThan(0.2);
    expect(Math.min(...heard)).toBeGreaterThanOrEqual(0);
  });

  it("halo: swings its light to the pointer, and back to its own way round", () => {
    const { scene, play } = at("halo", { speed: 0 });
    const way = () => Math.cos(play(3).uArc?.[0] ?? 0);
    const own = way();
    scene.pointer = { x: 260, y: 200, vx: 0, vy: 0, inside: true };
    expect(way()).toBeLessThan(-0.8);
    scene.pointer = { ...scene.pointer, inside: false };
    play(3);
    expect(way()).toBeCloseTo(own, 1);
    scene.settings = { ...scene.settings, turnOnHover: false };
    scene.pointer = { ...scene.pointer, inside: true };
    expect(way()).toBeCloseTo(own, 1);
  });

  it("comes down in detail where the frames are late, but never in a small box", () => {
    const detail = (size: number) => {
      const { scene, painter } = at("soft", {}, { width: size, height: size });
      const now = () =>
        typeof painter.detail === "function" ? painter.detail(scene.settings) : Number.NaN;
      const first = now();
      for (let frame = 0; frame < 40; frame++) painter.advance(0.06, scene);
      return now() / first;
    };
    expect(detail(800)).toBeLessThan(1);
    expect(detail(64)).toBe(1);
  });

  it("rings: shows fewer in a small box, and keeps them inside its sides", () => {
    const shown = (size: number) => {
      const here = at("rings", {}, { width: size, height: size }).play(0);
      const [count = 0, , from = 0, step = 0] = here.uRingForm ?? [];
      return { count, reach: 0.4 * (here.uFit?.[0] ?? 1) * (from + step * (count - 1)) };
    };
    expect(shown(64).count).toBeLessThan(shown(800).count);
    for (const size of [64, 800]) expect(shown(size).reach).toBeLessThan(0.5);
  });

  it("rings: keeps its bright sides at the left and the right, and turns only while it thinks", () => {
    const { scene, play } = at("rings");
    const lean = (seconds: number) => Math.abs(Math.sin(play(seconds).uRingTurn?.[0] ?? 1));
    expect(lean(1)).toBeLessThan(0.01);
    expect(lean(20)).toBeLessThan(0.01);
    scene.settings = { ...scene.settings, state: "thinking" };
    expect(lean(4)).toBeGreaterThan(0.3);
    scene.settings = { ...scene.settings, state: "speaking" };
    expect(lean(8)).toBeLessThan(0.05);
  });

  it("takes the playground's level of 0 as none in a download", () => {
    const frame = shaderAt<GlowOrbLook>(createFrame, controls, { state: "speaking", level: 0 });
    frame.painter.prepare?.(frame.scene);
    const heard = Array.from({ length: 5 }, () => frame.play(0.3).uLevel?.[0] ?? 0);
    expect(Math.max(...heard)).toBeGreaterThan(0.2);
  });

  it("shows its state as a still shape with reduced motion", () => {
    const { scene, play } = at("rings", { state: "idle" }, { still: true });
    expect(play(0).uMood).toEqual([1, 0, 0, 0]);
    scene.settings = { ...scene.settings, state: "speaking", level: 0.5 };
    expect(play(0).uMood).toEqual([0, 0, 0, 1]);
    expect(play(0).uLevel).toEqual([0.5]);
  });

  it("turns its colours round the wheel with hueShift, and greys them with saturation", () => {
    const { scene, play } = at("soft", { saturation: 0 });
    const [r = 0, g = 0, b = 0] = play(0).uColors ?? [];
    expect(Math.max(r, g, b) - Math.min(r, g, b)).toBeLessThan(0.01);
    scene.settings = { ...scene.settings, saturation: 1 };
    const plain = [...(play(0).uColors ?? [])];
    expect(plain[2]).toBeGreaterThan(plain[0] ?? 1);
    scene.settings = { ...scene.settings, hueShift: 120 };
    expect(play(0).uColors).not.toEqual(plain);
  });

  it("fills a small orb with fewer specks, so they never cover it", () => {
    const specks = (size: number) => {
      const { play, log } = at("glass", { sparks: 0 }, { width: size, height: size });
      play(0);
      return log.points;
    };
    expect(specks(64)).toBeGreaterThan(100);
    expect(specks(64)).toBeLessThan(1500);
    expect(specks(800)).toBe(glowOrbDefaults.dustCount);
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

    it(`${style}: lets the oldest of three quick rings finish before a fourth click comes`, () => {
      const here = at(style, {}, { pointer });
      const rings = (seconds: number) =>
        (here.play(seconds).uWaves ?? []).filter((_, index) => index % 3 === 2 && _ > 0).length;
      for (const x of [200, 400, 600]) {
        here.painter.press?.(x, 100, here.scene);
        here.play(0.36);
      }
      // The soonest a fourth click may come, the first ring has already faded out.
      expect(rings(0)).toBe(2);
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
