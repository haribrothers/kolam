import { act, render, screen, waitFor } from "@testing-library/react";
import { createRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { shaderAt } from "../../test/gl";
import { WaterRangoli, type WaterRangoliHandle } from ".";
import { controls } from "./controls";
import { waterRangoliPresets } from "./presets";
import { createWaterRangoli, rangoliOf } from "./water-rangoli.engine";

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  observeScreen.reset();
});

describe("US-MOT-57 WaterRangoli", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <WaterRangoli data-testid="box">
        <h2>Colour on the water at dusk</h2>
      </WaterRangoli>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(screen.getByRole("heading", { name: "Colour on the water at dusk" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen and in a hidden tab, and marks itself still with reduced motion", () => {
    const { unmount } = render(<WaterRangoli data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<WaterRangoli data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers 7 presets, the first of them its defaults", () => {
    expect(Object.keys(waterRangoliPresets)).toEqual([
      "temple-tank",
      "holi",
      "indigo-dye",
      "lamp-oil",
      "brass-vessel",
      "summer-road",
      "lodestone",
    ]);
    expect(Object.values(waterRangoliPresets)[0]).toEqual({});
  });

  it("shows a still CSS version in the same colours without WebGL2, and logs nothing", async () => {
    const error = vi.spyOn(console, "error");
    const warn = vi.spyOn(console, "warn");
    render(<WaterRangoli data-testid="box" />);
    const box = screen.getByTestId("box");
    act(() => observeScreen.show(box));
    await waitFor(() => expect(box.querySelector("[data-fallback]")).not.toBeNull());
    expect(box.querySelector("canvas")).toBeNull();
    expect(box.querySelector<HTMLElement>("[data-fallback]")?.style.backgroundImage).toContain(
      "var(--accent)",
    );
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  it("draws the same rangoli, still, in its own colours without WebGL2", async () => {
    render(<WaterRangoli color1="chart-3" data-testid="box" />);
    act(() => observeScreen.show(screen.getByTestId("box")));
    await waitFor(() => expect(screen.getByTestId("box").querySelector("svg path")).not.toBeNull());
    const paths = [...screen.getByTestId("box").querySelectorAll<SVGPathElement>("svg path")];
    expect(paths[1]?.style.stroke).toBe("var(--chart-3, var(--accent))");
    expect(paths[1]?.getAttribute("d")).toBe(rangoliOf(108, 100, 100).line);
  });

  it("lays the same rangoli for a seed, and others for other seeds", () => {
    const line = (seed: number) => rangoliOf(seed, 800, 400).line;
    expect(line(108)).toBe(line(108));
    expect(new Set([1, 2, 3, 4, 5].map(line)).size).toBe(5);
  });

  it("gives its box a splash through the ref, which does nothing where it can't move", () => {
    const ref = createRef<WaterRangoliHandle>();
    render(<WaterRangoli ref={ref} data-testid="box" />);
    expect(ref.current).toBe(screen.getByTestId("box"));
    expect(() => ref.current?.splash({ x: 10, y: 10 })).not.toThrow();
    expect(() => ref.current?.splash()).not.toThrow();
  });

  it("draws on a coarser grid where the graphics card can't keep up, and not for one late frame", () => {
    vi.stubGlobal("Path2D", class {});
    const { painter, scene, play } = shaderAt(createWaterRangoli, controls);
    painter.prepare?.(scene);
    const cells = () => Math.round(1 / (play(0.02).uTexel?.[1] ?? 1));
    const first = cells();
    painter.advance(0.1, scene);
    expect(cells()).toBe(first);
    for (let frame = 0; frame < 30; frame++) painter.advance(0.08, scene);
    expect(cells()).toBeLessThan(first);
  });

  it("times the graphics card before its first frame, and starts smaller only on a slow one", async () => {
    vi.stubGlobal("Path2D", class {});
    const start = async (pace: number) => {
      let clock = 0;
      vi.spyOn(performance, "now").mockImplementation(() => {
        clock += pace;
        return clock;
      });
      const { painter, scene, play } = shaderAt(createWaterRangoli, controls);
      await painter.ready?.();
      painter.prepare?.(scene);
      return { cells: Math.round(1 / (play(0.02).uTexel?.[1] ?? 1)), detail: painter.detail };
    };
    const quick = await start(1);
    const slow = await start(20);
    expect(quick.detail).toBe(1);
    expect(slow.detail).toBe(0.5);
    expect(slow.cells).toBeLessThan(quick.cells);
  });
});
