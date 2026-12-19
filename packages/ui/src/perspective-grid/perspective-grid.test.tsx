import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { PerspectiveGrid } from ".";
import { perspectiveGridPresets } from "./presets";
import { floorPace, perspectiveGridStyles } from "./styles";

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

describe("US-MOT-28 PerspectiveGrid", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <PerspectiveGrid data-testid="box">
        <h2>Two days in Chennai</h2>
      </PerspectiveGrid>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");

    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(screen.getByRole("heading", { name: "Two days in Chennai" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen and in a hidden tab, and marks itself still with reduced motion", () => {
    const { unmount } = render(<PerspectiveGrid data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<PerspectiveGrid data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers 4 presets, the first of them its defaults", () => {
    expect(Object.keys(perspectiveGridPresets)).toEqual([
      "temple-courtyard",
      "salt-pans",
      "long-corridor",
      "evening-ghat",
    ]);
    expect(Object.values(perspectiveGridPresets)[0]).toEqual({});
  });

  const layer = () => screen.getByTestId("box").querySelector<HTMLElement>("[aria-hidden=true]");

  it("recedes to its horizon with the perspective token, and moves slowly toward the viewer", () => {
    render(<PerspectiveGrid data-testid="box" horizon={30} />);
    const floor = layer()?.querySelector("[data-side=floor]");
    expect(floor).toHaveClass("[perspective:var(--perspective)]");
    expect(layer()?.style.getPropertyValue("--k-horizon")).toBe("30%");
    expect(floor?.firstElementChild?.className).toContain("animate-[kolam-floor-move");
    // The ambient duration is 12 s, so a floor of 80 px cells comes 40 px closer a second.
    expect(80 / (floorPace({ size: 80, speed: 1 }) * 12)).toBeCloseTo(40);
  });

  it("sends a soft band of the accent across it every 6 s with scan", () => {
    const { rerender } = render(<PerspectiveGrid data-testid="box" />);
    expect(layer()?.querySelector("[data-scan]")).toBeNull();
    rerender(<PerspectiveGrid data-testid="box" scan />);
    const band = layer()?.querySelector("[data-scan]");
    // Half the ambient duration of 12 s.
    expect(band?.className).toContain("kolam-floor-scan_calc(var(--duration-ambient)*0.5)");
    expect(layer()?.style.getPropertyValue("--k-glow")).toBe("var(--accent)");
  });

  it("adds a ceiling with both sides, the horizon in the middle", () => {
    render(<PerspectiveGrid data-testid="box" sides="both" horizon={20} />);
    expect(layer()?.querySelectorAll("[data-side]")).toHaveLength(2);
    expect(layer()?.style.getPropertyValue("--k-horizon")).toBe("50%");
  });

  it("holds still with reduced motion, without the band", () => {
    const { plane, scan } = perspectiveGridStyles();
    expect(plane()).toContain("group-data-still/perspective-grid:animate-none");
    expect(plane()).toContain("motion-reduce:animate-none");
    expect(scan()).toContain("motion-reduce:hidden");
  });
});
