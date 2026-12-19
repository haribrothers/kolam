import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { shaderAt } from "../../test/gl";

import { Spectrum } from ".";
import { controls } from "./controls";
import { spectrumPresets } from "./presets";
import { createSpectrum } from "./spectrum.engine";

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

  it("stops off screen and in a hidden tab, and marks itself still with reduced motion", () => {
    const { unmount } = render(<Spectrum data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<Spectrum data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers 5 presets, the first of them its defaults", () => {
    expect(Object.keys(spectrumPresets)).toEqual([
      "temple-glass",
      "festival-burst",
      "cut-glass",
      "mica-shards",
      "evening-prism",
    ]);
    expect(Object.values(spectrumPresets)[0]).toEqual({});
  });

  it("shows a still CSS version in the same colours without WebGL2, and logs nothing", async () => {
    const error = vi.spyOn(console, "error");
    const warn = vi.spyOn(console, "warn");
    render(<Spectrum data-testid="box" />);
    const box = screen.getByTestId("box");
    act(() => observeScreen.show(box));
    await waitFor(() => expect(box.querySelector("[data-fallback]")).not.toBeNull());
    expect(box.querySelector("canvas")).toBeNull();
    expect(box.querySelector<HTMLElement>("[data-fallback]")?.style.backgroundImage).toContain(
      "var(--chart-5, var(--accent))",
    );
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  it("splits into five theme colours in each of its four styles, turning slowly", () => {
    const styles = ["refract", "burst", "mosaic", "shards"] as const;
    const played = styles.map((style) => shaderAt(createSpectrum, controls, { style }).play(1));
    expect(played.map((uniforms) => uniforms.uStyle)).toEqual([[0], [1], [2], [3]]);
    expect(played[0]?.uCount).toEqual([5]);
    const { scene, play } = shaderAt(createSpectrum, controls);
    const [start, later] = [play(0).uTime?.[0] ?? 0, play(1).uTime?.[0] ?? 0];
    expect(later - start).toBeCloseTo(1);
    // Reduced motion: the same frame, however long it has been.
    scene.still = true;
    expect(play(5).uTime).toEqual([start]);
  });
});
