import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { shaderAt } from "../../test/gl";
import { ZariBands } from ".";
import { controls } from "./controls";
import { zariBandsPresets } from "./presets";
import type { ZariBandsLook } from "./styles";
import { createZariBands } from "./zari-bands.engine";

const at = (
  look: Partial<ZariBandsLook> = {},
  around?: Parameters<typeof shaderAt<ZariBandsLook>>[3],
) => shaderAt(createZariBands, controls, look, around);
const pointer = { x: 600, y: 100, vx: 0, vy: 0, inside: true };

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  observeScreen.reset();
});

describe("US-MOT-70 ZariBands", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <ZariBands data-testid="box">
        <h2>Silk for the wedding season</h2>
      </ZariBands>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none!", "-z-10");
    expect(screen.getByRole("heading", { name: "Silk for the wedding season" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen and in a hidden tab, and marks itself still with reduced motion", () => {
    const { unmount } = render(<ZariBands data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<ZariBands data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers its five presets, the first of them its defaults, each with a shape and colours", () => {
    expect(Object.keys(zariBandsPresets)).toEqual([
      "temple-silk",
      "wedding-zari",
      "satin",
      "copper",
      "moonlit",
    ]);
    expect(zariBandsPresets["temple-silk"]).toEqual({});
    const looks = Object.values(zariBandsPresets).map((preset) => controls.parse(preset));
    for (const name of ["bandWidth", "angle", "color"] as const)
      expect(new Set(looks.map((look) => look[name])).size, name).toBe(looks.length);
  });

  it("uses theme colours by default, and the ones it is given", () => {
    const { color, color2, ground } = controls.parse({});
    expect([color, color2, ground]).toEqual(["foreground", "accent", "transparent"]);
    const { painter, scene } = at({ color: "chart-4", color2: "#b87333" });
    expect(painter.colors(scene.settings)).toEqual(["var(--chart-4, var(--accent))", "#b87333"]);
  });

  it("shows still bands at the same slant and width without WebGL2, and logs nothing", async () => {
    const error = vi.spyOn(console, "error");
    const warn = vi.spyOn(console, "warn");
    render(<ZariBands preset="copper" angle={50} data-testid="box" />);
    act(() => observeScreen.show(screen.getByTestId("box")));
    const fallback = () => screen.getByTestId("box").querySelector("[data-fallback]");
    await waitFor(() => expect(fallback()).not.toBeNull());
    expect(screen.getByTestId("box").querySelector("canvas")).toBeNull();
    const html = fallback()?.outerHTML ?? "";
    expect(html).toContain("var(--chart-1");
    expect(html).toContain("height: 92px");
    expect(html).toContain("rotate(-50deg)");
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });
});

describe("US-MOT-70 what zari-bands draws", () => {
  it("moves on with time and speed, and draws numbers only", () => {
    const { play } = at({ speed: 2 });
    const first = structuredClone(play(0.02));
    for (const [name, value] of Object.entries(first))
      expect(value.every(Number.isFinite), name).toBe(true);
    const then = play(1).uTime ?? [];
    expect((then[0] ?? 0) - (first.uTime?.[0] ?? 0)).toBeCloseTo(2, 1);
    expect(play(0).uTime).toEqual(then);
  });

  it("sweeps the light in once, then settles; not with entrance off, nor in a still frame", () => {
    const swept = ({ uFinish = [] }: Record<string, number[]>) => uFinish[2] ?? -1;
    const moving = at();
    const seen = [0.02, 0.5, 0.5, 0.5, 1].map((seconds) => swept(moving.play(seconds)));
    expect(seen[0]).toBeLessThan(0.05);
    expect([...seen].sort((a, b) => a - b)).toEqual(seen);
    expect(seen.at(-1)).toBe(1);
    expect(swept(moving.play(5))).toBe(1);
    vi.restoreAllMocks();
    expect(swept(at({ entrance: false }).play(0.02))).toBe(1);
    vi.restoreAllMocks();
    expect(swept(at({}, { still: true }).play(0))).toBe(1);
  });

  it("slides the light after the pointer, and eases back when it leaves", () => {
    const { play, scene } = at();
    scene.pointer = pointer;
    const there = structuredClone(play(2).uPointer ?? []);
    expect(there[0]).toBeCloseTo(1.5, 1);
    expect(there[2]).toBeGreaterThan(0.95);
    scene.pointer = { ...pointer, inside: false };
    const near = [0.1, 0.4, 2].map((seconds) => play(seconds).uPointer?.[2] ?? 1);
    expect(near[0]).toBeGreaterThan(0.1);
    expect([...near].sort((a, b) => b - a)).toEqual(near);
    expect(near[2]).toBeLessThan(0.02);
    scene.settings = { ...scene.settings, followPointer: false };
    expect(play(0).uFinish?.[3]).toBe(0);
  });

  it("gives every option a part in its drawing", () => {
    // What is set elsewhere: by the component, or only over time.
    const elsewhere = /^(ground|paused|entrance|quiet.*)$/;
    const drawnWith = (more: Partial<ZariBandsLook>) => {
      const { play, painter, scene } = at(more);
      const uniforms = structuredClone(play(0.1));
      const colors = painter.colors(scene.settings);
      vi.restoreAllMocks();
      return JSON.stringify([uniforms, colors]);
    };
    const plain = drawnWith({});
    for (const [name, value] of Object.entries(controls.parse({}))) {
      if (elsewhere.test(name)) continue;
      const other =
        typeof value === "number" ? value + 1 : typeof value === "boolean" ? !value : "chart-1";
      expect(drawnWith({ [name]: other }), name).not.toBe(plain);
    }
  });

  it("takes up where it stopped when its canvas is made again", () => {
    const first = at();
    const before = structuredClone(first.play(1));
    const saved = first.painter.save?.();
    vi.restoreAllMocks();
    const second = at();
    second.painter.restore?.(saved, second.scene);
    const after = second.play(0);
    expect([after.uTime, after.uFinish]).toEqual([before.uTime, before.uFinish]);
  });
});
