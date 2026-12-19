import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { shaderAt } from "../../test/gl";

import { GlowOrb } from ".";
import { controls } from "./controls";
import { createGlowOrb } from "./glow-orb.engine";
import { glowOrbPresets } from "./presets";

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

  it("stops off screen and in a hidden tab, and marks itself still with reduced motion", () => {
    const { unmount } = render(<GlowOrb data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<GlowOrb data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers 5 presets, the first of them its defaults", () => {
    expect(Object.keys(glowOrbPresets)).toEqual([
      "oil-lamp",
      "glass-bangle",
      "bronze-bell",
      "full-moon",
      "sea-glass",
    ]);
    expect(Object.values(glowOrbPresets)[0]).toEqual({});
  });

  it("shows a still CSS version in the same colours without WebGL2, and logs nothing", async () => {
    const error = vi.spyOn(console, "error");
    const warn = vi.spyOn(console, "warn");
    render(<GlowOrb data-testid="box" />);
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

  it("eases between its four states instead of jumping", () => {
    const { scene, play } = shaderAt(createGlowOrb, controls);
    expect(play(0).uState).toEqual([1, 0, 0, 0]);
    scene.settings = { ...scene.settings, state: "thinking" };
    const [idle = 0, , thinking = 0] = play(0.2).uState ?? [];
    expect(idle).toBeGreaterThan(0.2);
    expect(thinking).toBeGreaterThan(0.2);
    expect(play(3).uState?.[2]).toBeCloseTo(1);
  });

  it("ripples with level while it speaks, easing after it", () => {
    const { scene, play } = shaderAt(createGlowOrb, controls, { state: "speaking" });
    expect(play(1).uLevel?.[0]).toBe(0);
    scene.settings = { ...scene.settings, level: 1 };
    expect(play(0.04).uLevel?.[0]).toBeLessThan(0.7);
    expect(play(1).uLevel?.[0]).toBeCloseTo(1);
  });

  it("shows its state as a still shape with reduced motion", () => {
    const { scene, play } = shaderAt(createGlowOrb, controls, { state: "idle" }, { still: true });
    expect(play(0).uState).toEqual([1, 0, 0, 0]);
    scene.settings = { ...scene.settings, state: "speaking", level: 0.5 };
    expect(play(0).uState).toEqual([0, 0, 0, 1]);
    expect(play(0).uLevel).toEqual([0.5]);
  });
});
