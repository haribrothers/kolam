import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { shaderAt } from "../../test/gl";

import { LightCorridor } from ".";
import { controls } from "./controls";
import { createLightCorridor } from "./light-corridor.engine";
import { lightCorridorPresets } from "./presets";

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

describe("US-MOT-54 LightCorridor", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <LightCorridor data-testid="box">
        <h2>Walk in at nine</h2>
      </LightCorridor>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(screen.getByRole("heading", { name: "Walk in at nine" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen and in a hidden tab, and marks itself still with reduced motion", () => {
    const { unmount } = render(<LightCorridor data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<LightCorridor data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers 5 presets, the first of them its defaults", () => {
    expect(Object.keys(lightCorridorPresets)).toEqual([
      "pillared-hall",
      "conch",
      "temple-well",
      "night-highway",
      "indigo-gallery",
    ]);
    expect(Object.values(lightCorridorPresets)[0]).toEqual({});
  });

  it("shows a still CSS version in the same colours without WebGL2, and logs nothing", async () => {
    const error = vi.spyOn(console, "error");
    const warn = vi.spyOn(console, "warn");
    render(<LightCorridor data-testid="box" />);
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

  it("leans its end toward the pointer, and not with reduced motion or lean at 0", () => {
    const pointer = { x: 700, y: 40, vx: 0, vy: 0, inside: true };
    const { scene, play } = shaderAt(createLightCorridor, controls, {}, { pointer });
    const leant = play(2);
    expect(leant.uPointer?.[0]).toBeCloseTo(1.75, 1);
    expect(leant.uPointer?.[2]).toBeGreaterThan(0.9);
    expect(leant.uLean).toEqual([0.5]);
    scene.still = true;
    expect(play(0).uPointer?.[2]).toBe(0);
  });

  it("draws each of its four styles", () => {
    const styles = ["corridor", "spiral", "fall", "road"] as const;
    expect(
      styles.map((style) => shaderAt(createLightCorridor, controls, { style }).play(0).uStyle?.[0]),
    ).toEqual([0, 1, 2, 3]);
  });
});
