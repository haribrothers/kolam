import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { DiyaLights } from ".";
import { diyaLightsPresets } from "./presets";
import { lampsOf } from "./styles";

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

describe("US-MOT-59 DiyaLights", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <DiyaLights data-testid="box">
        <h2>Happy Karthigai</h2>
      </DiyaLights>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");

    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(screen.getByRole("heading", { name: "Happy Karthigai" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen and in a hidden tab, and marks itself still with reduced motion", () => {
    const { unmount } = render(<DiyaLights data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<DiyaLights data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers 4 presets, the first of them its defaults", () => {
    expect(Object.keys(diyaLightsPresets)).toEqual([
      "karthigai",
      "festival-night",
      "one-wish",
      "temple-steps",
    ]);
    expect(Object.values(diyaLightsPresets)[0]).toEqual({});
  });

  const lamps = () => [
    ...screen.getByTestId("box").querySelectorAll<HTMLElement>("[aria-hidden=true] > div"),
  ];

  it("lights a row of 7 lamps, or a scatter, from 1 to 24", () => {
    const { rerender } = render(<DiyaLights data-testid="box" />);
    expect(lamps()).toHaveLength(7);
    expect(new Set(lamps().map((lamp) => lamp.style.getPropertyValue("--k-y"))).size).toBe(1);
    rerender(<DiyaLights data-testid="box" layout="scatter" count={99} />);
    expect(lamps()).toHaveLength(24);
    expect(new Set(lamps().map((lamp) => lamp.style.getPropertyValue("--k-y"))).size).toBe(24);
  });

  it("changes each flame slowly, at a pace of its own", () => {
    const paces = lampsOf({ layout: "row", count: 24, size: 72, speed: 2 }).map(
      ({ every }) => every * 12,
    );
    // Half a sway takes over half a second even at the fastest, so under one change of brightness a second and a half.
    expect(Math.min(...paces)).toBeGreaterThan(0.7);
    expect(new Set(paces).size).toBe(24);
  });

  it("keeps the lamps lit and still with reduced motion", () => {
    render(<DiyaLights data-testid="box" />);
    const moving = lamps()[0]?.querySelectorAll("[class*=animate-]") ?? [];
    expect(moving).toHaveLength(2);
    for (const part of moving)
      expect(part).toHaveClass("group-data-still/diya-lights:animate-none");
  });
});
