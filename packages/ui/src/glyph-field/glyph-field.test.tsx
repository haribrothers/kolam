import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import type { CreatePainter } from "../../lib/background/background";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { shaderAt } from "../../test/gl";

import { GlyphField } from ".";
import { controls } from "./controls";
import { createCalm } from "./glyph-field-calm.engine";
import { createGradient } from "./glyph-field-gradient.engine";
import { createLetters } from "./glyph-field-letters.engine";
import { createNeon } from "./glyph-field-neon.engine";
import { createTerminal } from "./glyph-field-terminal.engine";
import { controlsByStyle } from "./looks";
import { glyphFieldHomes, glyphFieldPresets } from "./presets";
import {
  type GlyphFieldLook,
  glyphFieldColorCount,
  glyphFieldColors,
  glyphFieldDefaults,
} from "./styles";

type Style = GlyphFieldLook["style"];
const engines: Record<Style, CreatePainter<GlyphFieldLook>> = {
  terminal: createTerminal,
  gradient: createGradient,
  neon: createNeon,
  letters: createLetters,
  calm: createCalm,
};
const styles = Object.keys(engines) as Style[];
const at = (
  style: Style,
  look: Partial<GlyphFieldLook> = {},
  around: Parameters<typeof shaderAt<GlyphFieldLook>>[3] = {},
) => {
  const shader = shaderAt<GlyphFieldLook>(
    engines[style],
    controls,
    { ...(glyphFieldPresets[glyphFieldHomes[style]] as Partial<GlyphFieldLook>), style, ...look },
    around,
  );
  shader.painter.prepare?.(shader.scene);
  return shader;
};
const pointer = { x: 200, y: 100, vx: 0, vy: 0, inside: true };

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

describe("US-MOT-55 GlyphField", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <GlyphField text="kolam" data-testid="box">
        <h2>Type that says where it is from</h2>
      </GlyphField>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(screen.getByRole("heading", { name: "Type that says where it is from" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen, in a hidden tab and when paused, and is still with reduced motion", () => {
    const { rerender, unmount } = render(<GlyphField data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    rerender(<GlyphField paused data-testid="box" />);
    expect(box()).toHaveAttribute("data-paused");
    rerender(<GlyphField data-testid="box" />);
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<GlyphField data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers at least 2 presets for each style, the first of all its defaults", () => {
    const named = Object.values(glyphFieldPresets).map(
      (preset: Partial<GlyphFieldLook>) => preset.style ?? "terminal",
    );
    for (const style of styles) {
      expect(named.filter((one) => one === style).length, style).toBeGreaterThanOrEqual(2);
      const home: Partial<GlyphFieldLook> = glyphFieldPresets[glyphFieldHomes[style]];
      expect(home.style ?? "terminal").toBe(style);
    }
    expect(Object.values(glyphFieldPresets)[0]).toEqual({});
    expect(controls.parse({})).toMatchObject(glyphFieldDefaults);
  });

  it("shows the screen, or the style its prop or its preset names", () => {
    const { rerender } = render(<GlyphField data-testid="box" />);
    const shown = () => screen.getByTestId("box").dataset.glyphs;
    expect(shown()).toBe("terminal");
    rerender(<GlyphField style="letters" data-testid="box" />);
    expect(shown()).toBe("letters");
    rerender(<GlyphField preset="deep-sea" data-testid="box" />);
    expect(shown()).toBe("neon");
    rerender(<GlyphField preset="deep-sea" style="calm" data-testid="box" />);
    expect(shown()).toBe("calm");
  });

  it("gives the playground only the controls each style uses", () => {
    expect(controlsByStyle.terminal).toContain("roundScreen");
    expect(controlsByStyle.letters).not.toContain("roundScreen");
    expect(controlsByStyle.neon).toContain("color5");
    expect(controlsByStyle.gradient).not.toContain("color5");
    for (const style of styles)
      for (const prop of ["text", "textSize", "textBlocks", "textHue", "textSway"])
        expect(controlsByStyle[style]).toContain(prop);
    const own = {
      terminal: ["swirl", "faults", "faultShift", "pointerHeat", "clickStyle"],
      gradient: ["shape", "glowOpacity", "clickStyle"],
      neon: ["roll", "viewAngle", "edgeBlur"],
      letters: ["spacing", "restColor", "clickStyle"],
    };
    for (const [style, props] of Object.entries(own))
      for (const prop of props) {
        expect(controlsByStyle[style]).toContain(prop);
        expect(controlsByStyle.calm).not.toContain(prop);
      }
  });

  it("keeps calm in the faint text colour, and gives each other style its own number of colours", () => {
    const colors = (style: Style) =>
      glyphFieldColors({
        ...glyphFieldDefaults,
        ...(glyphFieldPresets[glyphFieldHomes[style]] as Partial<GlyphFieldLook>),
        style,
      });
    expect(colors("calm")).toEqual(["var(--faint-foreground)", "var(--accent)"]);
    // The old screen glows in one colour, and the neon cloud in three until more are given.
    const used = { terminal: 1, gradient: 3, neon: 3, letters: 2, calm: 1 };
    for (const style of styles) {
      expect(colors(style)).toHaveLength(used[style] + 1);
      expect(at(style).play(0.02).uCount).toEqual([used[style]]);
      const all = { color2: "chart-1", color3: "chart-2", color4: "chart-3", color5: "chart-4" };
      const { uCount } = at(style, all as Partial<GlyphFieldLook>).play(0.02);
      expect(uCount).toEqual([glyphFieldColorCount[style]]);
    }
  });

  it("shows a still version with the word without WebGL2, and logs nothing", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const error = vi.spyOn(console, "error");
    for (const style of styles) {
      const { unmount } = render(
        <GlyphField style={style} text="kolam temple town" data-testid="box" />,
      );
      const box = screen.getByTestId("box");
      act(() => observeScreen.show(box));
      await waitFor(() => expect(box.querySelector("[data-fallback]")).not.toBeNull());
      expect(box.querySelector("canvas")).toBeNull();
      // Twelve characters at most, and none of them read out.
      expect(screen.getByText("kolam temple").closest("[aria-hidden=true]")).not.toBeNull();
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

    it(`${style}: holds one still frame with reduced motion, the word spelled`, () => {
      const { play } = at(style, { text: "kolam" }, { still: true, pointer });
      const first = structuredClone(play(0.02));
      expect(first.uGather?.[0]).toBe(1);
      expect(first.uPointer?.[2]).toBe(0);
      expect(play(3)).toEqual(first);
    });
  }

  it("gathers its glyphs to spell a word in the accent colour, then scatters them again", () => {
    const { play } = at("calm", { text: "kolam" });
    const room = () => play(0.02).uRoom?.[0] ?? 0;
    expect(room()).toBe(0);
    play(2);
    const some = room();
    expect(some).toBeGreaterThan(0);
    expect(some).toBeLessThan(1);
    play(4);
    expect(room()).toBe(1);
    play(6.5);
    expect(room()).toBe(0);
    expect(controls.parse({})).toMatchObject({ textColor: "accent", textPlace: "bottom" });
  });

  it("waves the word, tilts it to the pointer and splits its colours", () => {
    const word = (look: Partial<GlyphFieldLook>) =>
      at("terminal", { text: "kolam", ...look }).play(6);
    expect(word({ textWave: 0.8, textTilt: 0.6 }).uMove?.slice(0, 2)).toEqual([0.8, 0.6]);
    expect(word({ textFringe: 0 }).uSplit?.[0]).toBe(0);
    expect(word({ textFringe: 1 }).uSplit?.[0]).toBeGreaterThan(0.1);
  });

  it("draws the word from solid blocks, at the size asked for, and lets it sway", () => {
    const { uWord = [], uTint, uMove } = at("calm", { text: "kolam" }).play(6);
    expect(uTint?.[2]).toBeGreaterThan(0.5);
    expect(uMove?.[3]).toBe(1);
    const other = at("calm", { text: "kolam", textSway: false, textSize: 0.5 }).play(6);
    expect(other.uMove?.[3]).toBe(0);
    const tall = (box: ArrayLike<number> = []) => (box[3] ?? 0) - (box[1] ?? 0);
    expect(tall(other.uWord)).toBeCloseTo(tall(uWord) / 2, 1);
    expect(at("calm", { text: "kolam", textHue: 0 }).play(6).uTint?.[0]).toBe(0);
  });

  it("has about 40 blocks across a box 1200 px wide, in one colour", () => {
    const { uCells = [], uResolution = [], uCell = [] } = at("terminal").play(0.02);
    const aspect = (uResolution[0] ?? 0) / (uResolution[1] ?? 1);
    const across = (aspect / (uCell[0] ?? 1)) * (1200 / 800);
    expect(uCells[0]).toBeGreaterThan(0);
    expect(across).toBeGreaterThan(36);
    expect(across).toBeLessThan(46);
  });

  it("fills the neon cloud with well over a thousand glyphs, fewer on a touch screen", () => {
    const { play, log, scene } = at("neon");
    play(0.1);
    expect(log.instances).toBeGreaterThan(1_500);
    scene.coarse = true;
    const before = log.instances;
    play(0.1);
    expect(log.instances).toBeLessThan(before);
  });

  it("draws Latin letters unless a preset brings its own", () => {
    expect(glyphFieldPresets[glyphFieldHomes.letters].glyphs).toBe("letters");
    expect(glyphFieldPresets["palm-leaf"].glyphs).toMatch(/^\p{Script=Tamil}+$/u);
  });

  it("shifts bands sideways with glitch, no more than 3 times a second", () => {
    const shifts = (look: Partial<GlyphFieldLook>, still = false) => {
      const { play } = at("terminal", look, { still });
      let [before, count] = [0, 0];
      for (let step = 0; step < 500; step++) {
        const now = play(0.02).uBands?.[2] ?? 0;
        if (now !== 0 && before === 0) count++;
        before = now;
      }
      return count;
    };
    const often = shifts({ effect: "glitch", speed: 3 });
    expect(often).toBeGreaterThan(4);
    expect(often).toBeLessThanOrEqual(30);
    expect(shifts({ effect: "none", faults: 0 })).toBe(0);
    expect(shifts({ effect: "glitch" }, true)).toBe(0);
    // An old screen's faults keep to the same limit.
    expect(shifts({ faults: 1 })).toBeLessThanOrEqual(30);
    expect(shifts({ faults: 1 })).toBeGreaterThan(shifts({ faults: 0.2 }));
  });
});
